<template>
  <v-app>
    <v-app-bar v-if="mobile" density="comfortable" elevation="1">
      <v-app-bar-nav-icon aria-label="Abrir menu" :icon="icons.menu" @click="drawer = !drawer" />
      <v-app-bar-title>Fabroku</v-app-bar-title>

      <template #append>
        <ThemeMenu />
      </template>
    </v-app-bar>

    <v-navigation-drawer
      v-model="drawer"
      class="sidebar-container"
      :permanent="!mobile"
      :temporary="mobile"
    >
      <div class="sidebar-brand">
        <RouterLink class="sidebar-brand__link" to="/dashboard">
          <img alt="" class="sidebar-brand__logo" src="/favicon.svg">
          <span class="sidebar-brand__name">Fabroku</span>
        </RouterLink>

        <div class="d-flex align-center">
          <ThemeMenu v-if="!mobile" />
          <AdminNotificationsBell v-if="authStore.user?.is_superuser" />
        </div>
      </div>

      <v-list class="sidebar-nav" density="comfortable" nav>
        <v-list-item
          :prepend-icon="navIcon('/dashboard', icons.dashboardActive, icons.dashboard)"
          rounded="lg"
          title="Dashboard"
          to="/dashboard"
        />

        <v-list-item
          :prepend-icon="navIcon('/projects', icons.folderActive, icons.folder)"
          rounded="lg"
          title="Projetos"
          to="/projects"
        />

        <v-list-item
          v-if="authStore.user?.is_superuser"
          :prepend-icon="navIcon('/admin', icons.adminActive, icons.admin)"
          rounded="lg"
          title="Administração"
          to="/admin"
        />

        <v-list-item
          href="https://docs.fabroku.fabricadesoftware.ifc.edu.br"
          :prepend-icon="icons.docs"
          rel="noopener"
          rounded="lg"
          target="_blank"
          title="Documentação"
        >
          <template #append>
            <v-icon class="sidebar-nav__external" :icon="icons.openExternal" size="14" />
          </template>
        </v-list-item>
      </v-list>

      <v-spacer />

      <div class="sidebar-user">
        <UserAvatar
          :alt="authStore.user?.name || 'Usuário'"
          data-openreplay-obscured
          size="36"
          :src="authStore.user?.avatar_url"
        />

        <div class="sidebar-user__info" data-openreplay-obscured>
          <div class="sidebar-user__name" :title="authStore.user?.name ?? undefined">
            {{ authStore.user?.name || "Usuário" }}
          </div>
        </div>

        <v-tooltip location="top" text="Sair">
          <template #activator="{ props: tooltipProps }">
            <v-btn
              v-bind="tooltipProps"
              aria-label="Sair"
              class="sidebar-user__logout"
              data-kubai-trigger
              density="comfortable"
              :icon="icons.logout"
              size="small"
              variant="text"
              @click="handleLogout"
            />
          </template>
        </v-tooltip>
      </div>
    </v-navigation-drawer>

    <v-main class="mt-4 mx-0">
      <!-- A div com :key garante um único elemento para a Transition, seja qual for a página. -->
      <RouterView v-slot="{ Component, route: rota }">
        <Transition mode="out-in" name="page">
          <div :key="rota.path">
            <component :is="Component" />
          </div>
        </Transition>
      </RouterView>
    </v-main>

    <span aria-hidden="true" class="d-none">Peraza esteve aqui (;</span>
  </v-app>
</template>

<script setup lang="ts">
  import type { AppIcon } from '@/shared/icons'
  import { onMounted, onUnmounted, ref, watch } from 'vue'
  import { useRoute } from 'vue-router'
  import { useDisplay } from 'vuetify'
  import AdminNotificationsBell from '@/components/admin/AdminNotificationsBell.vue'
  import ThemeMenu from '@/components/ui/ThemeMenu.vue'
  import UserAvatar from '@/components/ui/UserAvatar.vue'
  import { useThemeMode } from '@/composables/useThemeMode'
  import { useWebMcpTools } from '@/composables/useWebMcpTools'
  import { icons } from '@/shared/icons'
  import { useAuthStore } from '@/stores'
  const authStore = useAuthStore()
  const { mobile } = useDisplay()
  const drawer = ref(!mobile.value)
  const route = useRoute()
  // Fica aqui (e não só no menu) para o modo "seguir o sistema" valer mesmo com a gaveta fechada.
  useThemeMode()

  // Ícone outline por padrão; a versão preenchida marca a seção ativa.
  function navIcon (path: string, filled: AppIcon, outline: AppIcon): AppIcon {
    return route.path === path || route.path.startsWith(`${path}/`) ? filled : outline
  }
  watch(() => route.fullPath, () => {
    if (mobile.value) drawer.value = false
  })
  watch(mobile, isMobile => {
    drawer.value = !isMobile
  })
  const webMcpTools = useWebMcpTools()

  onMounted(() => {
    authStore.checkAuth()
  })

  watch(() => authStore.isAuthenticated, isAuthenticated => {
    if (isAuthenticated) {
      webMcpTools.start()
    } else {
      webMcpTools.stop()
    }
  })

  onUnmounted(() => {
    webMcpTools.stop()
  })

  async function handleLogout () {
    await authStore.logout()
  }
</script>

<style scoped>
.sidebar-container {
  display: flex !important;
  flex-direction: column !important;
  height: 100% !important;
}

.sidebar-container :deep(.v-navigation-drawer__content) {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.sidebar-brand {
  align-items: center;
  display: flex;
  justify-content: space-between;
  padding: 16px 12px 8px 20px;
}

.sidebar-brand__link {
  align-items: center;
  color: inherit;
  display: flex;
  gap: 10px;
  text-decoration: none;
}

.sidebar-brand__logo {
  height: 28px;
  width: 28px;
}

.sidebar-brand__name {
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.sidebar-nav {
  padding: 8px 12px;
}

.sidebar-nav :deep(.v-list-item) {
  color: rgba(var(--v-theme-on-surface), 0.68);
  margin-bottom: 2px;
  transition: color 0.15s ease-out;
}

.sidebar-nav :deep(.v-list-item:hover) {
  color: rgb(var(--v-theme-on-surface));
}

.sidebar-nav :deep(.v-list-item__spacer) {
  width: 14px !important;
}

.sidebar-nav :deep(.v-list-item-title) {
  font-size: 0.9375rem;
  font-weight: 500;
}

/* Ativo: fundo tingido com a cor da marca e uma barra à esquerda. */
.sidebar-nav :deep(.v-list-item--active) {
  background-color: rgba(var(--v-theme-primary), 0.16);
  color: rgb(var(--v-theme-on-surface));
}

.sidebar-nav :deep(.v-list-item--active > .v-list-item__overlay) {
  opacity: 0;
}

.sidebar-nav :deep(.v-list-item--active)::after {
  background: rgb(var(--v-theme-primary));
  border-radius: 0 3px 3px 0;
  content: '';
  height: 18px;
  left: 0;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
}

.sidebar-nav__external {
  opacity: 0.6;
}

.sidebar-user {
  align-items: center;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  display: flex;
  gap: 12px;
  padding: 14px 12px 14px 20px;
}

.sidebar-user__info {
  flex: 1;
  min-width: 0;
}

.sidebar-user__name {
  font-size: 0.875rem;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-user__logout {
  color: rgba(var(--v-theme-on-surface), 0.6);
  transition: color 0.15s ease-out, background-color 0.15s ease-out;
}

.sidebar-user__logout:hover {
  background-color: rgba(var(--v-theme-error), 0.12);
  color: rgb(var(--v-theme-error));
}
</style>
