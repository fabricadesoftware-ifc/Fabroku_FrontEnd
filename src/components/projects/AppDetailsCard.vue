<template>
  <v-card class="mb-4">
    <v-card-title>Detalhes do App</v-card-title>

    <v-card-text>
      <v-list>
        <v-list-item>
          <template #prepend>
            <v-icon :icon="icons.gitBranch" />
          </template>

          <v-list-item-title>Repositório</v-list-item-title>

          <v-list-item-subtitle>
            <a :href="app.git" target="_blank">
              {{ app.git }}
            </a>
          </v-list-item-subtitle>
        </v-list-item>

        <v-list-item v-if="app.branch">
          <template #prepend>
            <v-icon :icon="icons.gitBranch" />
          </template>

          <v-list-item-title>Branch</v-list-item-title>
          <v-list-item-subtitle>{{ app.branch }}</v-list-item-subtitle>
        </v-list-item>

        <v-list-item>
          <template #prepend>
            <v-icon :icon="icons.gitCommit" />
          </template>

          <v-list-item-title>Último Commit</v-list-item-title>

          <v-list-item-subtitle>
            <span v-if="lastCommit">{{ lastCommit.sha_short }} — {{ lastCommit.message.split('\n')[0] }}</span>

            <span v-else-if="app.last_commit_sha">
              {{ app.last_commit_sha.slice(0, 7) }}
            </span>

            <span v-else>Nenhum deploy ainda</span>
          </v-list-item-subtitle>
        </v-list-item>

        <v-list-item v-if="app.domain">
          <template #prepend>
            <v-icon :icon="icons.globe" />
          </template>

          <v-list-item-title>URL do App</v-list-item-title>

          <v-list-item-subtitle>
            <a :href="getAppUrl(app.domain)" target="_blank">
              {{ getAppUrl(app.domain) }}
              <v-icon :icon="icons.openExternal" size="small" />
            </a>
          </v-list-item-subtitle>
        </v-list-item>

        <v-list-item v-if="app.port">
          <template #prepend>
            <v-icon>mdi-numeric</v-icon>
          </template>

          <v-list-item-title>Porta</v-list-item-title>
          <v-list-item-subtitle>{{ app.port }}</v-list-item-subtitle>
        </v-list-item>

        <v-list-item>
          <template #prepend>
            <v-icon :icon="icons.calendar" />
          </template>

          <v-list-item-title>Criado em</v-list-item-title>

          <v-list-item-subtitle>{{
            formatDate(app.created_at)
          }}</v-list-item-subtitle>
        </v-list-item>

        <v-list-item>
          <template #prepend>
            <v-icon>mdi-calendar-edit</v-icon>
          </template>

          <v-list-item-title>Atualizado em</v-list-item-title>

          <v-list-item-subtitle>{{
            formatDate(app.updated_at)
          }}</v-list-item-subtitle>
        </v-list-item>
      </v-list>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
  import type { App } from '@/modules/applications/domain/models'
  import { onMounted, ref, watch } from 'vue'

  import { appRepository } from '@/modules/applications/infrastructure/http/app-repository'
  import { icons } from '@/shared/icons'

  const props = defineProps<{
    app: App
  }>()

  const lastCommit = ref<{ sha: string, sha_short: string, message: string, author: string, date: string, url: string } | null>(null)

  async function carregarCommit () {
    if (!props.app.id) return
    try {
      const commit = await appRepository.getLastCommit(props.app.id)
      lastCommit.value = 'error' in commit ? null : commit
    } catch {
      // Detalhe do commit é complementar: sem ele fica o SHA curto.
    }
  }

  onMounted(carregarCommit)
  // Deploy novo troca o SHA; sem isso o card ficava no commit antigo (ou vazio) até o F5.
  watch(() => props.app.last_commit_sha, (novo, antigo) => {
    if (novo && novo !== antigo) void carregarCommit()
  })

  function formatDate (dateString?: string) {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function getAppUrl (domain?: string | null): string {
    if (!domain) return ''
    if (domain.startsWith('http://') || domain.startsWith('https://'))
      return domain
    return `https://${domain}`
  }
</script>
