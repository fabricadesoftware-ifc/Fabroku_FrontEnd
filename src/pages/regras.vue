<route lang="yaml">
meta:
  layout: false
</route>

<template>
  <LegalPage
    lead="Estas são as regras e os termos de uso do Fabroku. Para usar a plataforma, você precisa aceitá-los, junto com a política de privacidade."
    :sections="sections"
    title="Regras e termos de uso"
  />
</template>

<script setup lang="ts">
  import { CONTATO_PRIVACIDADE, type LegalSection } from '@/shared/termos'

  const sections: LegalSection[] = [
    {
      title: 'Sobre o Fabroku',
      items: [
        'O Fabroku é a plataforma de hospedagem de aplicações do Instituto Federal Catarinense (IFC) Campus Araquari, desenvolvida e mantida pela Fábrica de Software, programa de pesquisa e extensão do campus.',
      ],
    },
    {
      title: 'Aceite',
      items: [
        'Para usar o Fabroku depois do login, você precisa ler e aceitar estes termos e a Política de privacidade. O aceite fica registrado com a data e a versão do texto.',
        'Quando o texto mudar de forma relevante, pediremos um novo aceite no próximo acesso.',
      ],
    },
    {
      title: 'Quem pode usar',
      items: [
        'Estudantes com e-mail @estudantes.ifc.edu.br verificado na conta do GitHub.',
        'Professores e servidores com e-mail autorizado pela administração.',
        'A conta é pessoal: não compartilhe seu acesso nem tokens da CLI.',
      ],
    },
    {
      title: 'Finalidade',
      items: [
        'O Fabroku é para projetos acadêmicos, de aprendizado e da Fábrica de Software do IFC.',
        'Não é permitido usar a plataforma para fins comerciais ou para hospedar serviços de terceiros.',
      ],
    },
    {
      title: 'Limites de recursos',
      items: [
        'Estudantes: até 3 apps e 2 serviços (bancos de dados).',
        'Membros da Fábrica de Software: até 5 apps e 3 serviços.',
        'A administração pode ajustar esses limites caso a caso.',
        'Não tente contornar os limites (por exemplo, criando contas ou apps só para ganhar mais recursos).',
        'Remova apps e serviços que você não usa mais: os recursos do servidor são compartilhados.',
      ],
    },
    {
      title: 'É proibido',
      items: [
        'Mineração de criptomoedas ou qualquer uso que consuma recursos sem relação com o projeto.',
        'Envio de spam, phishing, malware ou qualquer conteúdo ilegal, incluindo pirataria.',
        'Varreduras, ataques ou testes de invasão contra a plataforma, outros apps ou sistemas externos sem autorização.',
        'Acessar ou tentar acessar apps, bancos de dados ou dados de outros usuários.',
        'Publicar senhas, chaves ou tokens no repositório: use as variáveis de ambiente do app.',
      ],
    },
    {
      title: 'Dados pessoais nos seus apps',
      items: [
        'Colete apenas os dados pessoais necessários para o projeto, conforme a LGPD.',
        'Não armazene dados sensíveis (saúde, documentos, dados bancários) de pessoas reais.',
        'Em testes e demonstrações, prefira dados fictícios.',
      ],
    },
    {
      title: 'Disponibilidade e backup',
      items: [
        'A plataforma não garante disponibilidade contínua: apps podem ser reiniciados ou ficar fora do ar em manutenções.',
        'Você é responsável pelo seu código e pelos seus dados. Faça backups do banco com a exportação (dumpdata) da plataforma.',
        'Apps e serviços removidos podem não ser recuperáveis.',
      ],
    },
    {
      title: 'Registro de atividades e da navegação',
      items: [
        'Deploys, comandos executados nos apps e sessões interativas ficam registrados para auditoria e suporte.',
        'Para medir o uso e encontrar erros, o painel registra estatísticas de acesso e a sua navegação depois do login (cliques, telas e chamadas ao servidor). Senhas, tokens, campos de formulário, e-mails, o seu nome e a sua foto são ocultados; as gravações da navegação são apagadas em até 2 dias.',
        'Com sua autorização na hora, a equipe de suporte pode ver sua tela ao vivo para ajudar; você pode recusar.',
        'Esses registros são acessíveis só à administração da plataforma. Os detalhes estão na Política de privacidade.',
      ],
    },
    {
      title: 'Descumprimento',
      intro: 'Se estas regras forem descumpridas, a administração pode, conforme a gravidade:',
      items: [
        'Parar ou remover apps e serviços.',
        'Reduzir limites ou suspender o acesso à plataforma.',
        'Comunicar a coordenação do curso ou a direção do campus.',
      ],
    },
    {
      title: 'Contato',
      items: [`Dúvidas sobre estas regras: ${CONTATO_PRIVACIDADE}.`],
    },
  ]
</script>
