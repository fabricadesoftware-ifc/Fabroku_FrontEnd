<template>
  <div class="rules-page">
    <main class="rules-wrap rules-body">
      <h1 class="rules-title">{{ title }}</h1>

      <p class="rules-lead">
        {{ lead }} Versão {{ TERMOS_VERSAO }}, atualizada em {{ TERMOS_ATUALIZADO_EM }}.
      </p>

      <section v-for="(section, index) in sections" :key="section.title" class="rules-section">
        <h2>{{ index + 1 }}. {{ section.title }}</h2>

        <p v-if="section.intro">{{ section.intro }}</p>

        <ul>
          <li v-for="item in section.items" :key="item">{{ item }}</li>
        </ul>
      </section>
    </main>

    <footer class="rules-footer">
      <div class="rules-wrap">
        Fabroku · Fábrica de Software · IFC ·
        <a href="/regras">Termos de uso</a> ·
        <a href="/privacidade">Política de privacidade</a>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
  // Página de texto legal (termos de uso / regras, política de privacidade).
  import { type LegalSection, TERMOS_ATUALIZADO_EM, TERMOS_VERSAO } from '@/shared/termos'

  defineProps<{
    title: string
    lead: string
    sections: LegalSection[]
  }>()
</script>

<style scoped>
  .rules-page {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background: #ffffff;
    color: #1f2328;
  }

  .rules-wrap {
    width: 100%;
    max-width: 760px;
    margin: 0 auto;
    padding: 0 16px;
  }

  .rules-body {
    flex: 1;
    padding-top: 40px;
    padding-bottom: 48px;
    line-height: 1.65;
  }

  .rules-title {
    font-size: 2rem;
    font-weight: 700;
    margin-bottom: 8px;
  }

  .rules-lead {
    color: #57606a;
    margin-bottom: 32px;
  }

  .rules-section h2 {
    font-size: 1.15rem;
    font-weight: 600;
    margin: 28px 0 8px;
  }

  .rules-section p {
    margin-bottom: 8px;
  }

  .rules-section ul {
    padding-left: 22px;
  }

  .rules-section li {
    margin-bottom: 4px;
  }

  .rules-footer {
    border-top: 1px solid #e5e7eb;
    padding: 20px 0;
    color: #57606a;
    font-size: 0.875rem;
  }

  .rules-footer a {
    color: inherit;
  }
</style>
