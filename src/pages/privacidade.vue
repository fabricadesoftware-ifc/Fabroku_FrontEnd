<route lang="yaml">
meta:
  layout: false
</route>

<template>
  <LegalPage
    lead="Esta política explica quais dados pessoais o Fabroku coleta, para quê e quais são os seus direitos."
    :sections="sections"
    title="Política de privacidade"
  />
</template>

<script setup lang="ts">
  import { CONTATO_PRIVACIDADE, type LegalSection } from '@/shared/termos'

  const sections: LegalSection[] = [
    {
      title: 'Quem cuida dos seus dados',
      items: [
        'O controlador dos dados é o Instituto Federal Catarinense (IFC) Campus Araquari. O Fabroku é desenvolvido e operado pela Fábrica de Software, programa de pesquisa e extensão do campus.',
        'O tratamento segue a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, LGPD).',
      ],
    },
    {
      title: 'Quais dados coletamos',
      items: [
        'Da sua conta do GitHub, no login: nome, e-mail verificado, foto de perfil e um token de acesso, usado só para listar e implantar os repositórios que você escolher.',
        'Na plataforma: projetos, apps, serviços, membros dos projetos, variáveis de ambiente e configurações que você cadastra.',
        'Registros técnicos: deploys, comandos executados nos apps, sessões interativas, tokens da CLI, data e hora de acesso e endereço IP, para segurança e auditoria.',
        'Uso e navegação: estatísticas de acesso e, depois do login, o registro da navegação descrito abaixo.',
      ],
    },
    {
      title: 'Para que usamos',
      items: [
        'Criar e manter seus apps e serviços, e aplicar os limites de recursos.',
        'Garantir a segurança da plataforma, investigar abusos e atender pedidos de suporte.',
        'Corrigir erros e melhorar o uso do Fabroku.',
      ],
    },
    {
      title: 'Registro de uso e da navegação',
      items: [
        'Estatísticas de acesso (Matomo): páginas visitadas, tempo de uso e erros, para entender como a plataforma é usada.',
        'Registro da navegação (OpenReplay), só de usuários logados que aceitaram estes termos: cliques, telas e chamadas ao servidor, para reproduzir e corrigir erros. Antes do envio são ocultados os campos de formulário, senhas, tokens, e-mails, o seu nome e a sua foto; nas chamadas ao servidor, também nome, e-mail, CPF, telefone e matrícula. Outras informações exibidas na tela (como nomes de projetos e de apps) podem aparecer. As gravações são apagadas automaticamente em até 2 dias.',
        'Suporte ao vivo: a equipe só vê sua tela ou controla o navegador se você autorizar na hora, e você pode recusar.',
        'As duas ferramentas ficam em servidores do próprio IFC, não em serviços de terceiros.',
      ],
    },
    {
      title: 'Base legal',
      items: [
        'Tratamos os dados para executar as atividades de ensino, pesquisa e extensão do IFC (LGPD, art. 7º, III, e art. 23) e com base no seu aceite destes termos e desta política, registrado na plataforma.',
      ],
    },
    {
      title: 'Com quem compartilhamos',
      items: [
        'Os dados não são vendidos nem cedidos para fins comerciais. Têm acesso a administração da plataforma (equipe da Fábrica de Software) e, nos projetos, os membros que você adicionar.',
        'O GitHub recebe as chamadas necessárias para o login e para acessar os repositórios que você escolher, conforme a política dele.',
      ],
    },
    {
      title: 'Por quanto tempo guardamos',
      items: [
        'Dados da conta e dos projetos: enquanto você usar a plataforma, ou até pedir a remoção.',
        'Registros técnicos e de auditoria: pelo tempo necessário para segurança e suporte.',
        'Gravações da navegação: até 2 dias.',
      ],
    },
    {
      title: 'Seus direitos',
      items: [
        'Você pode pedir a confirmação e o acesso aos seus dados, a correção de dados errados, a eliminação ou anonimização quando cabível, e informações sobre o compartilhamento (LGPD, art. 18).',
        `Para isso, ou para qualquer dúvida sobre seus dados, fale com: ${CONTATO_PRIVACIDADE}.`,
      ],
    },
    {
      title: 'Segurança',
      items: [
        'Usamos conexão segura (HTTPS), sessão em cookies httpOnly, controle de acesso por perfil e cópias de segurança. Variáveis de ambiente e tokens ficam restritos à plataforma.',
      ],
    },
  ]
</script>
