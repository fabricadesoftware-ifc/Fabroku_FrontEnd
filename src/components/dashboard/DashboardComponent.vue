<template>
  <v-container class="px-10 py-2" fluid>
    <div class="d-flex justify-space-between align-center mb-4">
      <h1 class="text-h4 mb-6">Dashboard</h1>
    </div>

    <!-- Quota Usage Cards -->
    <SkeletonCards
      v-if="loading && !quota"
      class="mb-4"
      :count="2"
      md="6"
      type="list-item-avatar, text"
    />

    <v-row v-else-if="quota" class="mb-4">
      <v-col cols="12" md="6">
        <v-card>
          <v-card-text>
            <div class="d-flex align-center justify-space-between mb-2">
              <div class="d-flex align-center">
                <v-icon class="mr-2" color="primary" :icon="icons.appWindow" />
                <span class="text-subtitle-1 font-weight-medium">Apps</span>
              </div>

              <v-chip
                :color="
                  quota.max_apps == null
                    ? 'grey'
                    : getQuotaColor(quota.apps_count, quota.max_apps)
                "
                variant="tonal"
              >
                {{
                  quota.max_apps == null
                    ? `${quota.apps_count} / ∞`
                    : `${quota.apps_count} / ${quota.max_apps}`
                }}
              </v-chip>
            </div>

            <v-progress-linear
              v-if="quota.max_apps != null"
              :color="getQuotaColor(quota.apps_count, quota.max_apps)"
              :model-value="(quota.apps_count / quota.max_apps) * 100"
              rounded
            />

            <v-progress-linear v-else color="grey" :model-value="0" rounded />
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card>
          <v-card-text>
            <div class="d-flex align-center justify-space-between mb-2">
              <div class="d-flex align-center">
                <v-icon class="mr-2" color="secondary" :icon="icons.database" />
                <span class="text-subtitle-1 font-weight-medium">Serviços</span>
              </div>

              <v-chip
                :color="
                  quota.max_services == null
                    ? 'grey'
                    : getQuotaColor(quota.services_count, quota.max_services)
                "
                variant="tonal"
              >
                {{
                  quota.max_services == null
                    ? `${quota.services_count} / ∞`
                    : `${quota.services_count} / ${quota.max_services}`
                }}
              </v-chip>
            </div>

            <v-progress-linear
              v-if="quota.max_services != null"
              :color="getQuotaColor(quota.services_count, quota.max_services)"
              :model-value="(quota.services_count / quota.max_services) * 100"
              rounded
            />

            <v-progress-linear v-else color="grey" :model-value="0" rounded />
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row>
      <!-- Projetos Recentes -->
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title class="d-flex justify-space-between align-center">
            <span>Projetos Recentes</span>

            <v-btn
              color="primary"
              text="Ver Todos"
              :to="'/projects'"
              variant="text"
            >
              Ver todos
            </v-btn>
          </v-card-title>

          <v-skeleton-loader v-if="loading" type="list-item-avatar-two-line@3" />

          <v-list v-else-if="recentProjects.length > 0">
            <v-list-item
              v-for="(project, i) in recentProjects"
              :key="project.id"
              class="stagger-item"
              :style="{ '--i': i }"
              :to="`/projects/${project.id}`"
            >
              <template #prepend>
                <v-icon :icon="icons.folder" />
              </template>

              <v-list-item-title>{{ project.name }}</v-list-item-title>

              <v-list-item-subtitle>
                Criado em {{ formatDate(project.created_at) }}
              </v-list-item-subtitle>
            </v-list-item>
          </v-list>

          <v-card-text v-else class="text-center text-grey">
            <v-icon class="mb-2" :icon="icons.folder" size="48" />
            <p>Nenhum projeto ainda</p>

            <v-btn class="mt-2" color="primary" to="/projects">
              Criar Projeto
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Apps Recentes -->
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title>Apps Recentes</v-card-title>

          <v-skeleton-loader v-if="loading" type="list-item-avatar-two-line@3" />

          <v-list v-else-if="recentApps.length > 0">
            <v-list-item
              v-for="(app, i) in recentApps"
              :key="app.id"
              class="stagger-item"
              :style="{ '--i': i }"
              :to="`/projects/${app.project}/${app.id}`"
            >
              <template #prepend>
                <StatusIcon :status="app.status" />
              </template>

              <v-list-item-title>{{ app.name }}</v-list-item-title>

              <v-list-item-subtitle>
                {{ formatGitUrl(app.git) }}
              </v-list-item-subtitle>

              <v-list-item-subtitle v-if="app.last_commit_sha" class="text-caption">
                <v-icon class="mr-1" color="primary" :icon="icons.gitCommit" size="12" />
                {{ app.last_commit_sha.slice(0, 7) }}
              </v-list-item-subtitle>

              <template #append>
                <v-chip :color="getStatusColor(app.status)" size="x-small">
                  {{ formatStatus(app.status) }}
                </v-chip>
              </template>
            </v-list-item>
          </v-list>

          <v-card-text v-else class="text-center text-grey">
            <v-icon class="mb-2" :icon="icons.appWindow" size="48" />
            <p>Nenhum app ainda</p>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Dialog Repositórios -->
    <v-dialog v-model="showRepos" max-width="600">
      <RepoSelector @cancel="showRepos = false" @select="handleRepoSelect" />
    </v-dialog>
  </v-container>
</template>

<script setup lang="ts">
  import type { GitRepo } from '@/modules/git/domain/models'
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import RepoSelector from '@/components/git/RepoSelector.vue'
  import { GetMyQuota } from '@/modules/administration'
  import { adminUserRepository } from '@/modules/administration/infrastructure/http/administration-repositories'
  import { icons } from '@/shared/icons'
  import { useAppStore, useProjectStore } from '@/stores'
  import { formatStatus, getStatusColor } from '@/utils/status'

  const router = useRouter()
  const projectStore = useProjectStore()
  const appStore = useAppStore()
  const getMyQuota = new GetMyQuota(adminUserRepository)

  const loading = ref(true)
  const showRepos = ref(false)

  const quota = ref<{
    max_apps: number | null
    max_services: number | null
    apps_count: number
    services_count: number
    can_create_app: boolean
    can_create_service: boolean
  } | null>(null)

  const _stats = computed(() => ({
    projects: projectStore.projects.length,
    apps: appStore.apps.length,
    running: appStore.apps.filter(a => a.status === 'RUNNING').length,
    errors: appStore.apps.filter(a => a.status === 'ERROR').length,
  }))

  const recentProjects = computed(() => {
    const sorted = [...projectStore.projects]
    sorted.sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime()
      const dateB = new Date(b.created_at || 0).getTime()
      return dateB - dateA
    })
    return sorted.slice(0, 5)
  })

  const recentApps = computed(() => {
    const sorted = [...appStore.apps]
    sorted.sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime()
      const dateB = new Date(b.created_at || 0).getTime()
      return dateB - dateA
    })
    return sorted.slice(0, 5)
  })

  onMounted(async () => {
    try {
      await Promise.all([
        projectStore.fetchProjects(),
        appStore.fetchApps(),
        getMyQuota.execute()
          .then(q => {
            quota.value = q
          })
          .catch(() => {}),
      ])
    } finally {
      loading.value = false
    }
  })

  function getQuotaColor (current: number, max: number | null): string {
    if (max == null) return 'grey'
    const ratio = current / max
    if (ratio >= 1) return 'error'
    if (ratio >= 0.8) return 'warning'
    return 'success'
  }

  function formatDate (dateString?: string) {
    if (!dateString) {
      return '-'
    }
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  function formatGitUrl (url?: string) {
    if (!url) return '-'
    const match = url.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/)
    return match ? match[1] : url
  }

  // Helpers importados de @/utils/status

  function handleRepoSelect (repo: GitRepo) {
    showRepos.value = false
    // Redireciona para criar projeto com o repo selecionado
    router.push({
      path: '/projects',
      query: { repo: repo.clone_url, name: repo.name },
    })
  }
</script>
