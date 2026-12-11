<template>
  <v-card class="mb-4">
    <v-card-title class="d-flex justify-space-between align-center flex-wrap ga-2">
      <span class="d-flex align-center">
        <v-icon class="mr-2" :icon="icons.database" />
        Serviços Vinculados
      </span>

      <div class="d-flex ga-2">
        <v-btn
          :disabled="!appName"
          :loading="linking"
          :prepend-icon="icons.link"
          size="small"
          variant="tonal"
          @click="emit('link')"
        >
          Vincular existente
        </v-btn>

        <v-menu location="bottom end">
          <template #activator="{ props: menuProps }">
            <v-btn
              v-bind="menuProps"
              color="primary"
              :disabled="!appName || creating"
              :prepend-icon="icons.addDatabase"
              size="small"
              variant="flat"
            >
              Criar serviço
            </v-btn>
          </template>

          <v-list density="compact" min-width="280" nav>
            <v-list-item
              v-for="opcao in opcoesCriar"
              :key="opcao.tipo"
              rounded="lg"
              :subtitle="opcao.descricao"
              :title="opcao.titulo"
              @click="emit('create', opcao.tipo)"
            >
              <template #prepend>
                <div class="service-icon service-icon--sm mr-3" :style="corDoTipo(opcao.tipo)">
                  <v-icon :icon="iconeDoTipo(opcao.tipo)" size="16" />
                </div>
              </template>
            </v-list-item>
          </v-list>
        </v-menu>
      </div>
    </v-card-title>

    <v-card-text>
      <v-alert
        v-if="error"
        class="mb-4"
        density="compact"
        type="error"
        variant="tonal"
      >
        {{ error }}
      </v-alert>

      <!-- Sem serviços -->
      <div v-if="!hasLinkedServices && !creating" class="text-center py-6 text-medium-emphasis">
        <v-icon class="mb-2" :icon="icons.database" size="40" />
        <p class="mb-1">Nenhum serviço vinculado</p>

        <p class="text-caption mb-0">
          Crie ou vincule PostgreSQL, PostGIS, Redis ou Armazenamento S3. A variável de conexão
          entra no app sozinha.
        </p>
      </div>

      <!-- Serviço sendo criado: aparece como uma linha a mais, com barra correndo -->
      <div v-if="creating" class="service-row service-row--creating">
        <div class="service-row__info">
          <div class="service-icon">
            <v-progress-circular indeterminate size="18" width="2" />
          </div>

          <div>
            <div class="font-weight-bold">Criando serviço…</div>

            <div class="text-caption text-medium-emphasis">
              Provisionando e configurando a variável de conexão no app.
            </div>
          </div>
        </div>

        <span aria-hidden="true" class="service-row__bar" />
      </div>

      <div
        v-for="(service, i) in services"
        :key="service.id"
        class="service-row stagger-item"
        :style="{ '--i': i }"
      >
        <div class="service-row__info">
          <div class="service-icon" :style="corDoTipo(service.service_type)">
            <v-icon :icon="iconeDoTipo(service.service_type)" size="20" />
          </div>

          <div style="min-width: 0;">
            <div class="d-flex align-center flex-wrap ga-2">
              <span class="font-weight-bold">{{ service.name }}</span>

              <span class="service-type" :style="corDoTipo(service.service_type)">
                {{ serviceTypeLabel(service.service_type) }}
              </span>
            </div>

            <div class="service-row__meta">
              <code>{{ service.container_name || '-' }}</code>

              <template v-if="service.image">
                <span aria-hidden="true">·</span>
                <code>{{ service.image }}<template v-if="service.image_version">:{{ service.image_version }}</template></code>
              </template>
            </div>
          </div>
        </div>

        <div class="d-flex align-center ga-1">
          <!-- Variável de conexão: clicar copia o nome -->
          <v-btn
            v-if="service.env_key"
            class="env-chip"
            :prepend-icon="copiado === service.id ? icons.check : icons.variable"
            size="small"
            variant="tonal"
            @click="copiar(service)"
          >
            <code>{{ service.env_key }}</code>

            <v-tooltip activator="parent" location="top">
              {{ copiado === service.id ? 'Copiado' : 'Copiar o nome da variável' }}
            </v-tooltip>
          </v-btn>

          <v-menu location="bottom end">
            <template #activator="{ props: menuProps }">
              <v-btn
                v-bind="menuProps"
                aria-label="Mais ações"
                density="comfortable"
                :icon="icons.more"
                :loading="unlinkingId === service.id || deletingId === service.id"
                size="small"
                variant="text"
              />
            </template>

            <v-list density="compact" min-width="230" nav>
              <v-list-item
                v-if="showUnlink !== false"
                :prepend-icon="icons.unlink"
                rounded="lg"
                subtitle="O serviço continua existindo"
                title="Desvincular"
                @click="emit('unlink', service.id!)"
              />

              <v-list-item
                base-color="error"
                :prepend-icon="icons.delete"
                rounded="lg"
                subtitle="Apaga o serviço e os dados"
                title="Excluir serviço"
                @click="emit('delete', service.id!)"
              />
            </v-list>
          </v-menu>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
  import type { Service } from '@/modules/services/domain/models'
  import type { AppIcon } from '@/shared/icons'
  import { computed, ref } from 'vue'

  import { useToast } from '@/shared/composables/useToast'
  import { icons } from '@/shared/icons'

  const props = defineProps<{
    services: Service[]
    appName?: string
    creating?: boolean
    linking?: boolean
    error?: string
    unlinkingId?: number | null
    deletingId?: number | null
    showUnlink?: boolean
  }>()

  const emit = defineEmits<{
    create: [serviceType: 'postgres' | 'postgis' | 's3']
    link: []
    unlink: [serviceId: number]
    delete: [serviceId: number]
  }>()

  const toast = useToast()
  const hasLinkedServices = computed(() => props.services.length > 0)

  const opcoesCriar = [
    { tipo: 'postgres', titulo: 'PostgreSQL', descricao: 'Banco relacional padrão' },
    { tipo: 'postgis', titulo: 'PostGIS', descricao: 'PostgreSQL com dados geoespaciais' },
    { tipo: 's3', titulo: 'Armazenamento S3', descricao: 'Arquivos e imagens enviados pelo app' },
  ] as const

  // Cor e ícone por tipo, para reconhecer o serviço de relance.
  const TIPOS: Record<string, { cor: string, icone: AppIcon }> = {
    postgres: { cor: '86, 146, 214', icone: icons.database },
    postgis: { cor: '38, 166, 154', icone: icons.mapPin },
    redis: { cor: '220, 56, 45', icone: icons.redis },
    s3: { cor: '236, 136, 30', icone: icons.bucket },
    rabbitmq: { cor: '255, 102, 0', icone: icons.rabbit },
  }

  function iconeDoTipo (tipo: string) {
    return TIPOS[tipo]?.icone ?? icons.database
  }

  function corDoTipo (tipo: string) {
    return { '--tipo': TIPOS[tipo]?.cor ?? 'var(--v-theme-primary)' }
  }

  function serviceTypeLabel (serviceType: Service['service_type']) {
    if (serviceType === 'postgres') return 'PostgreSQL'
    if (serviceType === 'postgis') return 'PostGIS'
    if (serviceType === 'redis') return 'Redis'
    if (serviceType === 's3') return 'Armazenamento S3'
    return 'RabbitMQ'
  }

  const copiado = ref<number | null>(null)
  async function copiar (service: Service) {
    if (!service.env_key) return
    try {
      await navigator.clipboard.writeText(service.env_key)
      copiado.value = service.id ?? null
      setTimeout(() => {
        if (copiado.value === service.id) copiado.value = null
      }, 1500)
    } catch {
      toast.error('Não foi possível copiar.')
    }
  }
</script>

<style scoped>
.service-row {
  align-items: center;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  display: flex;
  gap: 16px;
  justify-content: space-between;
  padding: 12px 0;
  position: relative;
}

.service-row:last-of-type {
  border-bottom: 0;
}

.service-row__info {
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
}

.service-row__meta {
  align-items: center;
  color: rgba(var(--v-theme-on-surface), 0.6);
  display: flex;
  flex-wrap: wrap;
  font-size: 12px;
  gap: 6px;
  margin-top: 2px;
}

.service-row__meta code {
  background: none;
  color: inherit;
  padding: 0;
}

.service-icon {
  align-items: center;
  background: rgba(var(--tipo, var(--v-theme-primary)), 0.16);
  border-radius: 10px;
  color: rgb(var(--tipo, var(--v-theme-primary)));
  display: flex;
  flex-shrink: 0;
  height: 38px;
  justify-content: center;
  width: 38px;
}

.service-icon--sm {
  border-radius: 8px;
  height: 28px;
  width: 28px;
}

.service-type {
  background: rgba(var(--tipo), 0.14);
  border-radius: 999px;
  color: rgb(var(--tipo));
  font-size: 11px;
  font-weight: 600;
  padding: 1px 8px;
}

.env-chip {
  letter-spacing: 0;
  text-transform: none;
}

.env-chip code {
  background: none;
  font-size: 12px;
  padding: 0;
}

/* Linha "Criando serviço…": barra correndo embaixo. */
.service-row--creating {
  overflow: hidden;
}

.service-row__bar {
  animation: creating-bar 1400ms ease-in-out infinite;
  background: rgb(var(--v-theme-primary));
  border-radius: 2px;
  bottom: -1px;
  height: 2px;
  left: 0;
  position: absolute;
  width: 30%;
}

@keyframes creating-bar {
  0% {
    transform: translateX(-100%);
  }

  100% {
    transform: translateX(340%);
  }
}

@media (max-width: 600px) {
  .service-row {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .service-row__bar {
    animation: none;
    width: 100%;
  }
}
</style>
