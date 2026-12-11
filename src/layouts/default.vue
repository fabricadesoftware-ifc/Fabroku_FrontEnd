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
      <div>
        <v-sheet class="d-flex align-center pr-5" elevation="0">
          <v-card
            class="d-flex align-center px-4 py-2 mt-3"
            elevation="0"
            rounded="lg"
          >
            <UserAvatar
              :alt="authStore.user?.name || 'Usuario'"
              data-openreplay-obscured
              :src="authStore.user?.avatar_url"
            />

            <div class="ml-2" data-openreplay-obscured>
              <div class="text-subtitle-2 font-weight-medium text-capitalize">
                {{ authStore.user?.name || "Usuário" }}
              </div>
            </div>
          </v-card>

          <v-spacer />

          <div class="d-flex align-center ga-1 mt-3">
            <ThemeMenu v-if="!mobile" />
            <AdminNotificationsBell v-if="authStore.user?.is_superuser" />
          </div>
        </v-sheet>

        <v-list class="d-flex flex-column align-center px-2">
          <v-list-item
            class="menu-item"
            link
            :prepend-icon="navIcon('/dashboard', icons.dashboardActive, icons.dashboard)"
            rounded="lg"
            title="Dashboard"
            to="/dashboard"
          />

          <v-list-item
            class="menu-item"
            link
            :prepend-icon="navIcon('/projects', icons.folderActive, icons.folder)"
            rounded="lg"
            title="Projetos"
            to="/projects"
          />

          <v-list-item
            v-if="authStore.user?.is_superuser"
            class="menu-item"
            link
            :prepend-icon="navIcon('/admin', icons.adminActive, icons.admin)"
            rounded="lg"
            title="Administração"
            to="/admin"
          />

          <v-list-item
            class="menu-item"
            href="https://docs.fabroku.fabricadesoftware.ifc.edu.br"
            link
            :prepend-icon="icons.docs"
            rel="noopener"
            rounded="lg"
            target="_blank"
            title="Documentação"
          />
        </v-list>
      </div>

      <v-spacer />

      <v-list class="d-flex flex-column align-center px-2">
        <v-list-item
          class="menu-item logout-button"
          data-kubai-trigger
          link
          :prepend-icon="icons.logout"
          rounded="lg"
          title="Sair"
          @click="handleLogout"
        />
      </v-list>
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

.menu-item {
  width: 100%;
  margin-bottom: 12px;
  height: 10px;
}

/* Reduz a margem do ícone */
.menu-item :deep(.v-list-item__spacer) {
  width: 16px !important;
}

/* Estilo do botão de logout */
.logout-button {
  transition: background-color 0.15s ease-out;
}

.logout-button:hover {
  background-color: rgba(244, 67, 54, 0.1);
}

.logout-button :deep(.v-list-item-title) {
  color: rgb(244, 67, 54);
}
</style>
