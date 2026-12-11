<template>
  <v-dialog max-width="440" :model-value="aberta" persistent>
    <v-card class="termos">
      <h2 class="termos__title">Termos de uso e privacidade</h2>

      <p class="termos__intro">
        Para continuar usando o Fabroku, leia os documentos abaixo e confirme que concorda.
      </p>

      <div class="termos__docs">
        <a
          v-for="doc in documentos"
          :key="doc.href"
          class="termos__doc"
          :href="doc.href"
          rel="noopener"
          target="_blank"
        >
          <v-icon class="termos__doc-icon" :icon="doc.icon" size="18" />
          <span class="termos__doc-label">{{ doc.label }}</span>
          <v-icon class="termos__doc-external" :icon="icons.openExternal" size="16" />
        </a>
      </div>

      <label class="termos__aceite" :class="{ 'termos__aceite--marcado': aceito }">
        <input v-model="aceito" class="termos__aceite-input" type="checkbox">

        <span aria-hidden="true" class="termos__aceite-box">
          <v-icon class="termos__aceite-check" :icon="icons.check" size="14" />
        </span>

        <span>Li e aceito os termos</span>
      </label>

      <v-alert
        v-if="erro"
        class="mt-4"
        density="compact"
        type="error"
        variant="tonal"
      >
        Não foi possível registrar o aceite. Tente de novo.
      </v-alert>

      <div class="termos__actions">
        <v-btn class="termos__sair" :disabled="enviando" variant="text" @click="authStore.logout()">Sair</v-btn>

        <v-btn
          class="termos__continuar"
          color="primary"
          :disabled="!aceito"
          :loading="enviando"
          variant="flat"
          @click="continuar"
        >
          Continuar
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
  // LGPD: janela obrigatória para quem está logado e ainda não aceitou a versão atual dos
  // termos de uso e da política de privacidade. Sem o aceite não dá para usar o Fabroku
  // (e a navegação não é gravada). O que é registrado fica explicado nos termos, não aqui.
  import { computed, ref } from 'vue'
  import { useRoute } from 'vue-router'
  import { icons } from '@/shared/icons'
  import { useAuthStore } from '@/stores'

  const authStore = useAuthStore()
  const route = useRoute()
  const aceito = ref(false)
  const enviando = ref(false)
  const erro = ref(false)

  const documentos = [
    { href: '/regras', label: 'Termos de uso', icon: icons.docs },
    { href: '/privacidade', label: 'Política de privacidade', icon: icons.lock },
  ]

  // As páginas dos próprios termos ficam livres para leitura.
  const paginaDosTermos = computed(() => ['/regras', '/regras/', '/privacidade', '/privacidade/'].includes(route.path))
  const aberta = computed(() => authStore.isAuthenticated && !authStore.termosAceitos && !paginaDosTermos.value)

  async function continuar () {
    enviando.value = true
    erro.value = false
    try {
      await authStore.aceitarTermos()
      aceito.value = false
    } catch {
      erro.value = true
    } finally {
      enviando.value = false
    }
  }
</script>

<style scoped>
.termos {
  --termos-secundario: rgba(var(--v-theme-on-surface), 0.64);
  --termos-atenuado: rgba(var(--v-theme-on-surface), 0.48);

  border-radius: 16px;
  padding: 24px;
}

.termos__title {
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1.3;
  margin-bottom: 8px;
}

.termos__intro {
  color: var(--termos-secundario);
  font-size: 0.875rem;
  line-height: 1.55;
  margin-bottom: 20px;
}

.termos__docs {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.termos__doc {
  align-items: center;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 10px;
  color: rgb(var(--v-theme-on-surface));
  display: flex;
  font-size: 0.875rem;
  font-weight: 500;
  gap: 12px;
  padding: 12px 16px;
  text-decoration: none;
  transition: background-color 0.15s ease-out;
}

.termos__doc:hover {
  background-color: rgba(var(--v-theme-on-surface), 0.04);
}

.termos__doc:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.termos__doc-icon,
.termos__doc-external {
  color: var(--termos-atenuado);
}

.termos__doc-external {
  transition: color 0.15s ease-out;
}

.termos__doc:hover .termos__doc-external {
  color: var(--termos-secundario);
}

.termos__doc-label {
  flex: 1;
}

/* Checkbox próprio: input nativo invisível (teclado e leitor de tela continuam funcionando). */
.termos__aceite {
  align-items: center;
  cursor: pointer;
  display: flex;
  font-size: 0.875rem;
  gap: 8px;
  user-select: none;
}

.termos__aceite-input {
  height: 1px;
  opacity: 0;
  position: absolute;
  width: 1px;
}

.termos__aceite-box {
  align-items: center;
  border: 1.5px solid var(--termos-atenuado);
  border-radius: 4px;
  display: flex;
  flex-shrink: 0;
  height: 18px;
  justify-content: center;
  transition: background-color 0.15s ease-out, border-color 0.15s ease-out;
  width: 18px;
}

.termos__aceite:hover .termos__aceite-box {
  border-color: var(--termos-secundario);
}

.termos__aceite-check {
  color: rgb(var(--v-theme-on-primary));
  opacity: 0;
  transition: opacity 0.15s ease-out;
}

.termos__aceite--marcado .termos__aceite-box {
  background-color: rgb(var(--v-theme-primary));
  border-color: rgb(var(--v-theme-primary));
}

.termos__aceite--marcado .termos__aceite-check {
  opacity: 1;
}

.termos__aceite-input:focus-visible + .termos__aceite-box {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.termos__actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 28px;
}

.termos__sair {
  color: var(--termos-secundario);
}

/* Desabilitado: degrau neutro de superfície, em vez do primário desbotado. */
.termos__continuar.v-btn--disabled {
  background-color: rgba(var(--v-theme-on-surface), 0.08);
  color: var(--termos-atenuado);
  opacity: 1;
}
</style>
