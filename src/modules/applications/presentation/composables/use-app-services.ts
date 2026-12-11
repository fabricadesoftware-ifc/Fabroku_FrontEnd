import type { ServiceRepository } from '@/modules/services/application/ports/service-repository'
import type { Service, ServiceType } from '@/modules/services/domain/models'

import { onScopeDispose, ref } from 'vue'

import { getHttpErrorData } from '@/shared/errors/http-error'

/** A criação rodou no servidor e falhou (a mensagem já aparece na linha do serviço). */
export class ServiceProvisioningFailed extends Error {}

interface AppServicesOptions {
  serviceRepository: ServiceRepository
  appId: () => number | undefined
  projectId: string
  waitForTask: (taskId?: string) => Promise<unknown>
}

export function useAppServices (options: AppServicesOptions) {
  const services = ref<Service[]>([])
  const availableServices = ref<Service[]>([])
  const creating = ref(false)
  const linking = ref(false)
  const unlinkingId = ref<number | null>(null)
  const deletingId = ref<number | null>(null)
  const error = ref('')
  const linkError = ref('')
  // Mensagem de falha da criação, por id do serviço (a criação roda no servidor).
  const failures = ref<Record<number, string>>({})
  // Uma vigia por serviço em criação: sobrevive a recarregar a página, porque nasce do fetch().
  const watchers = new Map<number, Promise<boolean>>()
  let disposed = false
  onScopeDispose(() => {
    disposed = true
  })

  async function fetch () {
    const appId = options.appId()
    if (!appId) {
      return
    }
    try {
      const response = await options.serviceRepository.getByApp(appId)
      services.value = response.results
      for (const service of response.results) {
        if (service.id && isProvisioning(service)) {
          watchProvisioning(service.id)
        }
      }
    } catch (error_) {
      console.error('Erro ao buscar serviços:', error_)
    }
  }

  /** Serviço ainda sendo criado no servidor: sem contêiner e com a task de criação. */
  function isProvisioning (service: Service) {
    return !service.container_name && Boolean(service.task_id)
  }

  function sleep (milliseconds: number) {
    return new Promise(resolve => setTimeout(resolve, milliseconds))
  }

  /** Acompanha a criação até terminar. true = pronto, false = falhou. */
  function watchProvisioning (serviceId: number): Promise<boolean> {
    const existing = watchers.get(serviceId)
    if (existing) {
      return existing
    }
    if (failures.value[serviceId]) {
      return Promise.resolve(false)
    }

    const watcher = (async () => {
      while (!disposed) {
        try {
          const status = await options.serviceRepository.getStatus(serviceId)
          if (status.state === 'SUCCESS') {
            await fetch()
            return true
          }
          if (status.state === 'FAILURE') {
            failures.value = { ...failures.value, [serviceId]: status.status || 'A criação do serviço falhou.' }
            return false
          }
        } catch (error_) {
          console.error('Erro ao consultar a criação do serviço:', error_)
        }
        await sleep(3000)
      }
      return false
    })()
    watchers.set(serviceId, watcher)
    void watcher.finally(() => watchers.delete(serviceId))
    return watcher
  }

  function isReady (service: Service) {
    return Boolean(service.container_name) && !service.task_id
  }

  function formatOption (service: Service) {
    const labels: Record<ServiceType, string> = {
      postgres: 'PostgreSQL',
      postgis: 'PostGIS',
      redis: 'Redis',
      s3: 'Armazenamento S3',
      rabbitmq: 'RabbitMQ',
    }
    return `${service.name} · ${labels[service.service_type]}`
  }

  function formatError (error_: unknown, fallback: string) {
    const data = getHttpErrorData(error_)
    if (!data) {
      return fallback
    }
    if (typeof data === 'string') {
      return data
    }
    if (data.quota) {
      return `Limite de serviços atingido: você possui ${data.current} de ${data.limit} serviços permitidos.`
    }
    if (typeof data.error === 'string') {
      return data.error
    }
    if (typeof data.detail === 'string') {
      return data.detail
    }

    const fieldErrors = data.name || data.non_field_errors
    if (Array.isArray(fieldErrors)) {
      return fieldErrors.join(' ')
    }
    if (typeof fieldErrors === 'string') {
      return fieldErrors
    }
    return fallback
  }

  async function createDatabase (serviceType: ServiceType) {
    const appId = options.appId()
    if (!appId) {
      return
    }
    creating.value = true
    error.value = ''
    try {
      const result = await options.serviceRepository.create({ app: appId, service_type: serviceType })
      // O serviço já entra na lista como "Criando…"; a criação continua no servidor
      // mesmo se a página fechar, e o fetch() de quem voltar retoma o acompanhamento.
      await fetch()
      creating.value = false
      if (result.id && !(await watchProvisioning(result.id))) {
        throw new ServiceProvisioningFailed(failures.value[result.id] ?? 'A criação do serviço falhou.')
      }
      return result
    } catch (error_) {
      if (!(error_ instanceof ServiceProvisioningFailed)) {
        error.value = formatError(error_, 'Não foi possível criar o banco de dados. Tente novamente.')
      }
      throw error_
    } finally {
      creating.value = false
    }
  }

  async function openLinkOptions () {
    try {
      const response = await options.serviceRepository.getByProject(options.projectId)
      linkError.value = ''
      availableServices.value = response.results.filter(service => !service.app && isReady(service))
      return availableServices.value
    } catch (error_) {
      linkError.value = formatError(error_, 'Não foi possível carregar os serviços disponíveis.')
      throw error_
    }
  }

  async function link (serviceId: number) {
    const appId = options.appId()
    if (!appId) {
      return
    }
    linking.value = true
    linkError.value = ''
    try {
      const result = await options.serviceRepository.link(serviceId, appId)
      await options.waitForTask(result.task_id)
      await fetch()
      return result
    } catch (error_) {
      linkError.value = formatError(error_, 'Não foi possível vincular o serviço.')
      throw error_
    } finally {
      linking.value = false
    }
  }

  async function unlink (serviceId: number) {
    unlinkingId.value = serviceId
    try {
      const result = await options.serviceRepository.unlink(serviceId)
      await options.waitForTask(result.task_id)
      await fetch()
      return result
    } finally {
      unlinkingId.value = null
    }
  }

  async function remove (serviceId: number) {
    const { [serviceId]: _removida, ...restantes } = failures.value
    failures.value = restantes
    deletingId.value = serviceId
    try {
      const result = await options.serviceRepository.remove(serviceId)
      await options.waitForTask(result.task_id)
      await fetch()
      return result
    } finally {
      deletingId.value = null
    }
  }

  return {
    services,
    availableServices,
    creating,
    linking,
    unlinkingId,
    deletingId,
    error,
    linkError,
    failures,
    fetch,
    createDatabase,
    openLinkOptions,
    link,
    unlink,
    remove,
    isReady,
    isProvisioning,
    formatOption,
    formatError,
  }
}
