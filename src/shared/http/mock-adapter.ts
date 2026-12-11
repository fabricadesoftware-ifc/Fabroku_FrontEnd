/**
 * Adapter axios de demonstração (somente com `npm run dev:mock`).
 * Responde todas as rotas usadas pelo frontend com dados fictícios,
 * permitindo validar as telas e a responsividade sem o backend.
 */
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { AxiosError } from 'axios'

const now = new Date().toISOString()
const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString()

const me = {
  id: 1,
  username: 'jonatasperaza',
  email: 'jonatasperaza@exemplo.com',
  name: 'jonatasperaza',
  avatar_url: null,
  is_superuser: true,
  is_fabric: true,
  termos_aceitos: true,
  is_active: true,
  date_joined: ago(60 * 24 * 90),
  last_login: ago(5),
  max_apps: 10,
  max_services: 10,
  apps_count: 3,
  services_count: 2,
}

const users = [
  me,
  { ...me, id: 2, username: 'maria', email: 'maria@exemplo.com', name: 'Maria Souza', is_superuser: false, apps_count: 2, services_count: 1 },
  { ...me, id: 3, username: 'joao', email: 'joao@exemplo.com', name: 'João Pereira', is_superuser: false, is_active: false, apps_count: 0, services_count: 0 },
]

const projectUsers = users.map(u => ({ id: u.id, name: u.name, email: u.email, avatar_url: null }))

const projects = [
  { id: 'p1', name: 'Portal do Aluno', users: [1, 2], users_detail: projectUsers.slice(0, 2), created_at: ago(60 * 24 * 30), updated_at: ago(60), is_owner: true },
  { id: 'p2', name: 'Sistema de Estágios', users: [1, 3], users_detail: [projectUsers[0], projectUsers[2]], created_at: ago(60 * 24 * 12), updated_at: ago(300), is_owner: true },
  { id: 'p3', name: 'Feira de Ciências', users: [2], users_detail: [projectUsers[1]], created_at: ago(60 * 24 * 3), updated_at: ago(900), is_owner: false },
]

const services = [
  { id: 1, name: 'portal-db', service_type: 'postgres', app: 1, project: 'p1', container_name: 'dokku.postgres.portal-db', env_key: 'DATABASE_URL', image: 'postgres', image_version: '16', host: 'dokku-postgres-portal-db', port: 5432, created_at: ago(5000), updated_at: ago(100) },
  { id: 2, name: 'portal-cache', service_type: 'redis', app: null, project: 'p1', container_name: 'dokku.redis.portal-cache', env_key: 'REDIS_URL', image: 'redis', image_version: '7', host: 'dokku-redis-portal-cache', port: 6379, created_at: ago(4000), updated_at: ago(100) },
  { id: 3, name: 'estagios-db', service_type: 'postgis', app: 3, project: 'p2', container_name: 'dokku.postgis.estagios-db', env_key: 'DATABASE_URL', image: 'postgis/postgis', image_version: '16', host: 'dokku-postgis-estagios-db', port: 5432, created_at: ago(3000), updated_at: ago(100) },
]
// Serviços em criação: get_service_status responde PROGRESS até prontoEm.
const provisionando = new Map<number, { prontoEm: number, falha: boolean, concluir: () => void }>()

const apps = [
  { id: 1, name: 'portal-api', git: 'https://github.com/exemplo/portal-api', branch: 'main', project: 'p1', created_at: ago(60 * 24 * 20), updated_at: ago(30), status: 'RUNNING', domain: 'portal-api.exemplo.com.br', port: 5000, variables: { DEBUG: 'false', SECRET_KEY: '••••••••', ALLOWED_HOSTS: '*' }, task_id: null, name_dokku: 'portal-api', is_owner: true, services: [services[0]], last_commit_sha: 'a1b2c3d4e5f6' },
  { id: 2, name: 'portal-web', git: 'https://github.com/exemplo/portal-web', branch: 'main', project: 'p1', created_at: ago(60 * 24 * 18), updated_at: ago(120), status: 'STOPPED', domain: 'portal.exemplo.com.br', port: 3000, variables: { VITE_API: 'https://portal-api.exemplo.com.br' }, task_id: null, name_dokku: 'portal-web', is_owner: true, services: [], last_commit_sha: 'f6e5d4c3b2a1' },
  { id: 3, name: 'estagios-api', git: 'https://github.com/exemplo/estagios-api', branch: 'develop', project: 'p2', created_at: ago(60 * 24 * 9), updated_at: ago(15), status: 'DEPLOYING', domain: null, port: null, variables: {}, task_id: 'task-demo', name_dokku: 'estagios-api', is_owner: true, services: [services[2]], last_commit_sha: '0123456789ab' },
  { id: 4, name: 'feira-site', git: 'https://github.com/exemplo/feira-site', branch: 'main', project: 'p3', created_at: ago(60 * 24 * 2), updated_at: ago(600), status: 'FAILED', domain: null, port: null, variables: {}, task_id: null, name_dokku: 'feira-site', is_owner: false, services: [], last_commit_sha: 'abcdef012345' },
]

const logLevels = ['INFO', 'SUCCESS', 'DOKKU', 'WARNING', 'ERROR', 'DEBUG']
const logCategories = ['DEPLOY', 'SYSTEM', 'GIT', 'CONFIG', 'DATABASE', 'DOMAIN', 'SSL', 'CREATE']
const logs = Array.from({ length: 24 }, (_, i) => ({
  id: i + 1,
  app: (i % 4) + 1,
  task_id: 'task-antiga',
  message: ['Clonando repositório...', 'Build iniciado', 'Instalando dependências', 'Configurando domínio', 'Certificado SSL emitido', 'Aplicação iniciada'][i % 6],
  level: logLevels[i % logLevels.length],
  category: logCategories[i % logCategories.length],
  metadata: {},
  progress: Math.min(100, (i + 1) * 4),
  created_at: ago(60 - i * 2),
}))

// Processos do Procfile (a escala do mock muda estes números).
const processes = [
  { id: 1, process_name: 'web', quantity: 1, desired_quantity: 1, current_quantity: 1, last_synced_at: ago(12) },
  { id: 2, process_name: 'worker', quantity: 2, desired_quantity: 2, current_quantity: 2, last_synced_at: ago(12) },
]

const page = <T>(results: T[]) => ({ count: results.length, next: null, previous: null, results })

type Handler = (config: InternalAxiosRequestConfig, match: RegExpMatchArray) => unknown

// Operações simuladas: deploy (6 s) e iniciar/parar/reiniciar (3,5 s) terminam sozinhos,
// com progresso, como no backend. Um app já em DEPLOYING conta a partir de quando é visto.
// Falha de deploy, no console: localStorage.setItem('fabroku-mock-deploy-falha', '1')
const DEPLOY_MS = 6000
const OPERACAO_MS = 3500
const DESTINO: Record<string, string> = { DEPLOYING: 'RUNNING', STARTING: 'RUNNING', RESTARTING: 'RUNNING', STOPPING: 'STOPPED' }
const operacoes = new Map<number, { inicio: number, fim: number }>()
const deployInicio = new Map<string, number>()

// Logs que um deploy de verdade grava (progress igual ao do backend), liberados ao longo dos 6 s.
const ETAPAS_DEPLOY: Array<[number, string, string]> = [
  [3, 'SYSTEM', 'Deploy recebido pelo Fabroku'],
  [10, 'GIT', 'Sincronizando o repositório'],
  [40, 'DEPLOY', 'Build: instalando dependências'],
  [90, 'DEPLOY', 'Release: subindo os processos'],
  [95, 'SSL', 'Conferindo domínio e certificado SSL'],
  [100, 'DEPLOY', 'Deploy concluído'],
]

function logsDoDeploy (taskId: string) {
  const inicio = deployInicio.get(taskId)
  if (inicio === undefined) {
    return null
  }
  const fracao = (Date.now() - inicio) / DEPLOY_MS
  return ETAPAS_DEPLOY
    .filter((_, i) => i / (ETAPAS_DEPLOY.length - 1) <= fracao)
    .map(([progress, category, message], i) => ({
      id: 10_000 + i, app: 0, task_id: taskId, message, level: progress === 100 ? 'SUCCESS' : 'INFO',
      category, metadata: {}, progress, created_at: new Date(inicio + i * 1000).toISOString(),
    }))
}

function iniciaOperacao (app: (typeof apps)[number], status: string) {
  const agora = Date.now()
  app.status = status
  app.task_id = `task-${status.toLowerCase()}-${agora}`
  operacoes.set(app.id, { inicio: agora, fim: agora + (status === 'DEPLOYING' ? DEPLOY_MS : OPERACAO_MS) })
  if (status === 'DEPLOYING') {
    deployInicio.set(app.task_id, agora)
  }
  return { status: 'accepted', message: 'Tarefa enfileirada', task_id: app.task_id }
}

function avancaOperacao (app: (typeof apps)[number]) {
  const destino = DESTINO[app.status]
  if (!destino) {
    return app
  }
  if (!operacoes.has(app.id)) {
    // Já estava em andamento quando a tela abriu.
    const agora = Date.now()
    operacoes.set(app.id, { inicio: agora, fim: agora + DEPLOY_MS })
    if (app.task_id) {
      deployInicio.set(app.task_id, agora)
    }
  }
  if (Date.now() >= operacoes.get(app.id)!.fim) {
    operacoes.delete(app.id)
    const falhou = app.status === 'DEPLOYING' && globalThis.localStorage?.getItem('fabroku-mock-deploy-falha')
    app.status = falhou ? 'FAILED' : destino
  }
  return app
}

function progressoDa (app: (typeof apps)[number]) {
  const op = operacoes.get(app.id)
  if (!op) {
    return 100
  }
  return Math.round(Math.min(1, (Date.now() - op.inicio) / (op.fim - op.inicio)) * 100)
}

function appPorId (id: string) {
  return avancaOperacao(apps.find(a => a.id === Number(id)) ?? apps[0]!)
}

const routes: Array<[string, RegExp, Handler]> = [
  ['GET', /^\/auth\/check\/$/, () => ({ user: me })],
  ['GET', /^\/auth\/users\/me\/$/, () => me],
  ['POST', /^\/auth\/logout\/$/, () => ({})],
  ['GET', /^\/auth\/users\/admin_list\/$/, () => users],
  ['GET', /^\/auth\/users\/my_quota\/$/, () => ({ max_apps: 10, max_services: 10, apps_count: 3, services_count: 2, can_create_app: true, can_create_service: true })],
  ['GET', /^\/auth\/users\/$/, () => page(users)],
  ['GET', /^\/auth\/users\/(\d+)\/$/, (_c, m) => users.find(u => u.id === Number(m[1])) ?? me],
  ['POST', /^\/auth\/users\/(\d+)\/toggle_fabric\/$/, (_c, m) => {
    const alvo = users.find(u => u.id === Number(m[1])) ?? me
    alvo.is_fabric = !alvo.is_fabric
    return alvo
  }],
  ['POST', /^\/auth\/users\/(\d+)\/(toggle_active|toggle_admin|set_quota)\/$/, (_c, m) => users.find(u => u.id === Number(m[1])) ?? me],
  ['GET', /^\/platform\/config\/$/, () => ({ organization_name: 'Fábrica de Software', privileged_role_label: 'Fabric', regular_role_label: 'Aluno', app_domain_suffix: 'exemplo.com.br' })],
  ['GET', /^\/projects\/projects\/$/, () => page(projects)],
  ['GET', /^\/projects\/projects\/([\w-]+)\/$/, (_c, m) => projects.find(p => p.id === m[1]) ?? projects[0]],
  ['POST', /^\/projects\/projects\/$/, c => ({ ...projects[0], ...JSON.parse(c.data ?? '{}'), id: 'p-new' })],
  ['PATCH', /^\/projects\/projects\/([\w-]+)\/$/, (_c, m) => projects.find(p => p.id === m[1]) ?? projects[0]],
  ['DELETE', /^\/projects\/projects\/([\w-]+)\/$/, () => ({})],
  ['GET', /^\/apps\/apps\/check_name\/$/, c => ({ available: true, name: c.params?.name })],
  ['GET', /^\/apps\/apps\/$/, c => page(c.params?.project ? apps.filter(a => a.project === c.params.project) : apps)],
  // Criar app de verdade: entra na lista e começa o deploy (6 s).
  ['POST', /^\/apps\/apps\/$/, c => {
    const pedido = JSON.parse(c.data ?? '{}')
    const nome = String(pedido.name ?? 'novo-app')
    const app = {
      ...structuredClone(apps[1]!),
      ...pedido,
      id: Math.max(...apps.map(a => a.id)) + 1,
      name: nome,
      name_dokku: pedido.name_dokku || nome,
      domain: `${nome}.exemplo.com.br`,
      variables: pedido.variables ?? {},
      services: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_owner: true,
    }
    apps.push(app)
    const tarefa = iniciaOperacao(app, 'DEPLOYING')
    return { ...app, task_id: tarefa.task_id, status: 'DEPLOYING' }
  }],
  ['GET', /^\/apps\/apps\/(\d+)\/$/, (_c, m) => appPorId(m[1]!)],
  ['PUT', /^\/apps\/apps\/(\d+)\/$/, (_c, m) => apps.find(a => a.id === Number(m[1])) ?? apps[0]],
  ['PATCH', /^\/apps\/apps\/(\d+)\/$/, (_c, m) => apps.find(a => a.id === Number(m[1])) ?? apps[0]],
  ['DELETE', /^\/apps\/apps\/(\d+)\/$/, () => ({ status: 'accepted', message: 'Remoção agendada', task_id: 'task-demo' })],
  // Como o backend: salvar reinicia o app, e durante o reinício a alteração é recusada (409).
  ['PATCH', /^\/apps\/apps\/(\d+)\/env_vars\/$/, (c, m) => {
    const app = appPorId(m[1]!)
    if (DESTINO[app.status]) {
      return { __status: 409, error: `App está em estado ${app.status}. Aguarde a operação atual terminar.` }
    }
    const pedido = JSON.parse(c.data ?? '{}')
    ;(app as unknown as { variables: Record<string, string> }).variables = pedido.variables ?? {}
    const taskId = pedido.restart && app.status === 'RUNNING' ? iniciaOperacao(app, 'RESTARTING').task_id : null
    return { app, updated_keys: [], removed_keys: [], restarted: taskId !== null, task_id: taskId }
  }],
  ['GET', /^\/apps\/apps\/(\d+)\/get_app_status\/$/, (_c, m) => {
    const app = appPorId(m[1]!)
    // Task órfã (o bug de produção): a task nunca termina, só o app muda de status.
    // No console: localStorage.setItem('fabroku-mock-task-orfa', '1')
    if (DESTINO[app.status] || globalThis.localStorage?.getItem('fabroku-mock-task-orfa')) {
      return { task_id: app.task_id, state: 'PROGRESS', current: progressoDa(app), total: 100, status: 'Em andamento' }
    }
    return { task_id: app.task_id, state: app.status === 'FAILED' ? 'FAILURE' : 'SUCCESS', current: 100, total: 100, status: 'Concluído' }
  }],
  ['POST', /^\/apps\/apps\/(\d+)\/(start|stop|restart)\/$/, (_c, m) => {
    const app = apps.find(a => a.id === Number(m[1])) ?? apps[0]!
    const status = { start: 'STARTING', stop: 'STOPPING', restart: 'RESTARTING' }[m[2] as 'start' | 'stop' | 'restart']
    return { ...iniciaOperacao(app, status), status }
  }],
  ['GET', /^\/apps\/apps\/(\d+)\/processes\/$/, () => ({ max_instances: 5, processes })],
  ['POST', /^\/apps\/apps\/(\d+)\/redeploy\/$/, (_c, m) => iniciaOperacao(apps.find(a => a.id === Number(m[1])) ?? apps[0]!, 'DEPLOYING')],
  ['POST', /^\/apps\/apps\/(\d+)\/scale_processes\/$/, c => {
    const pedido = JSON.parse(c.data ?? '{}').processes ?? {}
    for (const proc of processes) {
      if (typeof pedido[proc.process_name] === 'number') {
        proc.quantity = proc.desired_quantity = proc.current_quantity = pedido[proc.process_name]
        proc.last_synced_at = new Date().toISOString()
      }
    }
    return { status: 'accepted', message: 'Tarefa enfileirada', task_id: 'task-escala' }
  }],
  ['POST', /^\/apps\/apps\/(\d+)\/run_command\/$/, () => ({ status: 'accepted', message: 'Tarefa enfileirada', task_id: 'task-demo' })],
  ['GET', /^\/apps\/apps\/(\d+)\/allowed_commands\/$/, () => ({ commands: ['python manage.py migrate', 'python manage.py createsuperuser'], prefixes: ['python manage.py'] })],
  ['GET', /^\/apps\/apps\/(\d+)\/last_commit\/$/, () => ({ sha: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678', sha_short: 'a1b2c3d', message: 'feat: nova tela de dashboard', author: 'jonatasperaza', date: ago(45), url: 'https://github.com/exemplo/portal-api/commit/a1b2c3d' })],
  ['GET', /^\/apps\/services\/$/, c => page(services.filter(s =>
    (!c.params?.project || String(s.project) === String(c.params.project))
    && (!c.params?.app || String(s.app) === String(c.params.app)),
  ))],
  // Criar serviço de verdade: entra na lista e já vem vinculado ao app pedido.
  ['POST', /^\/apps\/services\/$/, c => {
    const pedido = JSON.parse(c.data ?? '{}')
    const tipo = String(pedido.service_type ?? 'postgres')
    const app = apps.find(a => a.id === Number(pedido.app))
    const nome = pedido.name || `${app?.name ?? 'app'}-${tipo === 'redis' ? 'cache' : 'db'}`
    const imagem: Record<string, [string, string, string, number]> = {
      postgres: ['postgres', '16', 'DATABASE_URL', 5432],
      postgis: ['postgis/postgis', '16', 'DATABASE_URL', 5432],
      redis: ['redis', '7', 'REDIS_URL', 6379],
    }
    const [image, versao, envKey, port] = imagem[tipo] ?? imagem.postgres!
    // Como no backend: nasce "provisionando" (sem contêiner, com task_id) e fica pronto em ~8 s.
    // Para simular falha: localStorage.setItem('fabroku-mock-servico-falha', '1')
    const servico = {
      id: Math.max(...services.map(sv => sv.id)) + 1,
      name: nome, service_type: tipo, app: app?.id ?? null, project: app?.project ?? String(pedido.project ?? 'p1'),
      container_name: null as string | null, env_key: envKey, image, image_version: versao, task_id: `task-servico-${Date.now()}` as string | null,
      host: 'provisionando...', port, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    }
    services.push(servico as unknown as (typeof services)[number])
    provisionando.set(servico.id, {
      prontoEm: Date.now() + 8000,
      falha: localStorage.getItem('fabroku-mock-servico-falha') === '1',
      concluir: () => {
        servico.container_name = `dokku.${tipo}.${nome}`
        servico.host = `dokku-${tipo}-${nome}`
        servico.task_id = null
        if (app) {
          ;(app.services as unknown[]).push(servico)
          ;(app.variables as Record<string, string>)[envKey] = `${tipo}://${nome}:••••@dokku-${tipo}-${nome}:${port}/${nome.replaceAll('-', '_')}`
        }
      },
    })
    return { ...servico }
  }],
  ['GET', /^\/git\/repos$/, () => [
    { id: 1, name: 'meu-tcc', full_name: 'jonatasperaza/meu-tcc', html_url: 'https://github.com/jonatasperaza/meu-tcc', description: 'TCC: API em Django', private: false, default_branch: 'main', clone_url: 'https://github.com/jonatasperaza/meu-tcc.git', ssh_url: 'git@github.com:jonatasperaza/meu-tcc.git' },
    { id: 2, name: 'portal-api', full_name: 'jonatasperaza/portal-api', html_url: 'https://github.com/jonatasperaza/portal-api', description: null, private: false, default_branch: 'main', clone_url: 'https://github.com/jonatasperaza/portal-api.git', ssh_url: 'git@github.com:jonatasperaza/portal-api.git' },
  ]],
  ['GET', /^\/git\/branches$/, () => ['main', 'develop']],
  ['GET', /^\/apps\/services\/(\d+)\/get_service_status\/$/, (_c, m) => {
    const p = provisionando.get(Number(m[1]))
    if (!p) {
      return { task_id: 'task-demo', state: 'SUCCESS', current: 100, total: 100, status: 'Concluído' }
    }
    const falta = p.prontoEm - Date.now()
    if (falta > 0) {
      return { task_id: 'task-servico', state: 'PROGRESS', current: Math.round(100 - falta / 80), total: 100, status: 'Provisionando o serviço…' }
    }
    if (p.falha) {
      return { task_id: 'task-servico', state: 'FAILURE', status: 'Falha ao criar o contêiner do serviço (simulada).' }
    }
    p.concluir()
    provisionando.delete(Number(m[1]))
    return { task_id: 'task-servico', state: 'SUCCESS', current: 100, total: 100, status: 'Concluído' }
  }],
  ['POST', /^\/apps\/services\/(\d+)\/(link|unlink)\/$/, (_c, m) => services.find(s => s.id === Number(m[1])) ?? services[0]],
  ['DELETE', /^\/apps\/services\/(\d+)\/$/, () => ({})],
  ['GET', /^\/admin-api\/notifications\/unread_count\/$/, () => ({ count: 2 })],
  ['POST', /^\/auth\/termos\/aceitar\/$/, () => ({})],
  ['GET', /^\/logs\/$/, c => page(c.params?.app ? logs.filter(l => l.app === Number(c.params.app)) : logs)],
  ['GET', /^\/logs\/stream\/([\w-]+)\/$/, (_c, m) => ({ logs: logsDoDeploy(m[1]!) ?? logs.slice(0, 8) })],
  ['GET', /^\/logs\/app-runtime\/$/, () => ({ lines: Array.from({ length: 30 }, (_, i) => `[${ago(30 - i)}] GET /api/health 200 ${10 + i}ms`) })],
  ['GET', /^\/logs\/(\d+)\/$/, (_c, m) => logs.find(l => l.id === Number(m[1])) ?? logs[0]],
  ['GET', /^\/git\/branches$/, () => ['main', 'develop', 'feature/nova-home']],
  ['GET', /^\/git\/repos$/, () => [
    { id: 1, name: 'portal-api', full_name: 'exemplo/portal-api', html_url: 'https://github.com/exemplo/portal-api', description: 'API do portal', private: true, default_branch: 'main', clone_url: 'https://github.com/exemplo/portal-api.git', ssh_url: 'git@github.com:exemplo/portal-api.git' },
    { id: 2, name: 'portal-web', full_name: 'exemplo/portal-web', html_url: 'https://github.com/exemplo/portal-web', description: 'Frontend do portal', private: false, default_branch: 'main', clone_url: 'https://github.com/exemplo/portal-web.git', ssh_url: 'git@github.com:exemplo/portal-web.git' },
  ]],
  ['GET', /^\/admin-api\/storage-usage\/$/, () => ({
    total_bytes: 734_003_200,
    total_formatted: '700 MB',
    services: services.map((s, i) => ({ service_id: s.id, service_name: s.name, container_name: s.container_name, project_id: s.project, project_name: projects.find(p => p.id === s.project)?.name ?? '', app_id: s.app, app_name: apps.find(a => a.id === s.app)?.name ?? null, size_bytes: 200_000_000 + i * 100_000_000, size_formatted: `${200 + i * 100} MB` })),
  })],
]

// Atraso das respostas falsas. Para ver skeletons e transições com calma, no console:
// localStorage.setItem('fabroku-mock-delay', '1500')  (volta ao normal com removeItem)
function mockDelay (): number {
  const salvo = Number(globalThis.localStorage?.getItem('fabroku-mock-delay'))
  return Number.isFinite(salvo) && salvo > 0 ? salvo : 120
}

export const mockAdapter: AxiosAdapter = async config => {
  const method = (config.method ?? 'get').toUpperCase()
  const url = (config.url ?? '').split('?')[0]
  for (const [m, regex, handler] of routes) {
    const match = m === method ? url.match(regex) : null
    if (match) {
      await new Promise(resolve => setTimeout(resolve, mockDelay()))
      // Clona, como num HTTP de verdade: devolver o objeto do mock deixaria a store
      // apontando para ele, e mudanças feitas aqui não disparariam a reatividade.
      const data = structuredClone(handler(config, match)) as { __status?: number, error?: string }
      // Uma rota pode simular erro HTTP devolvendo { __status, error }.
      if (data && typeof data === 'object' && data.__status) {
        const response = { data: { error: data.error }, status: data.__status, statusText: 'Erro', headers: {}, config }
        throw new AxiosError(data.error ?? 'Erro', 'ERR_BAD_RESPONSE', config, null, response)
      }
      return { data, status: 200, statusText: 'OK', headers: {}, config }
    }
  }
  console.warn('[mock] rota sem mock:', method, url)
  return { data: {}, status: 200, statusText: 'OK', headers: {}, config, request: { now } }
}
