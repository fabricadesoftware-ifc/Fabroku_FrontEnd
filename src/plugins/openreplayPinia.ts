import type { PiniaPluginContext, StoreGeneric } from 'pinia'
/**
 * Estado dos stores Pinia nas gravações do OpenReplay (https://sessoes.fabricadesoftware.ifc.edu.br).
 *
 * O tracker vem do snippet do index.html (window.OpenReplay, só em produção). Este plugin só liga
 * cada store nele quando o tracker termina de carregar: cada action vira um evento na aba "State"
 * da gravação, com o estado do store naquele momento.
 *
 * Token e senha NUNCA saem do navegador: qualquer chave com esse nome (ou valor com cara de JWT)
 * vira "[oculto]". Pela LGPD, dados pessoais também não saem: e-mail (chave ou valor), nome de pessoa,
 * username, CPF, telefone, matrícula etc. "name"/"nome" só é escondido em objeto com cara de pessoa
 * (tem email/username/first_name...), então nome de app/projeto continua aparecendo. Ids e listas vão.
 * Variáveis de ambiente dos apps só levam os nomes; chave terminada em KEY/SECRET/_URL e o
 * usuário:senha@ de URLs também viram "[oculto]".
 *
 * A versão de @openreplay/tracker no package.json tem que ser a mesma do s.js servido no sessoes.
 */
import trackerVuex from '@openreplay/tracker-vuex'

const SENSIVEL = /(token|passwords?\d*|senha\d*|secret|jwt|authorization|cookie|key|_url)$|^(access|refresh)$/i
// Variáveis de ambiente dos apps (SECRET_KEY, DATABASE_URL com senha, chaves do S3...): só os nomes vão.
const AMBIENTE = /^(variables|env_?vars|environment|env)$/i
// usuário:senha@ dentro de qualquer URL
const CREDENCIAL_URL = /(\w+:\/\/)[^\s/@:]+:[^\s/@]+@/g
const JWT = /^(Bearer\s+)?eyJ[\w-]+\.[\w-]+\.[\w-]*$/
const PESSOAL = /^(e[-_]?mail|email_?\w*|\w*_email|username|user_?name|nome_?(completo|social|usuario)?|first_?name|last_?name|full_?name|display_?name|cpf|rg|telefone|celular|phone(_?number)?|whatsapp|matricula|data_?nascimento|birth_?date|endereco|address)$/i
const NOME = /^(name|nome)$/i
const PESSOA = /^(e[-_]?mail|username|first_?name|last_?name|cpf|matricula|is_staff|is_superuser|avatar|foto)$/i
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g

function limpar (valor: unknown, profundidade = 0): unknown {
  if (typeof valor === 'string') {
    return JWT.test(valor) ? '[oculto]' : valor.replace(CREDENCIAL_URL, '$1[oculto]@').replace(EMAIL, '[e-mail oculto]')
  }
  if (!valor || typeof valor !== 'object') {
    return valor
  }
  if (profundidade > 8) {
    return '[...]'
  }
  if (Array.isArray(valor)) {
    return valor.map(item => limpar(item, profundidade + 1))
  }
  const saida: Record<string, unknown> = {}
  const pessoa = Object.keys(valor).some(chave => PESSOA.test(chave))
  for (const [chave, item] of Object.entries(valor)) {
    if (AMBIENTE.test(chave) && item && typeof item === 'object' && !Array.isArray(item)) {
      saida[chave] = Object.fromEntries(Object.keys(item).map(nome => [nome, '[oculto]']))
      continue
    }
    const esconder = SENSIVEL.test(chave) || PESSOAL.test(chave) || (pessoa && NOME.test(chave))
    saida[chave] = esconder ? '[oculto]' : limpar(item, profundidade + 1)
  }
  return saida
}

type Ligador = (nome: string) => ((store: StoreGeneric) => void) | undefined

const pendentes: StoreGeneric[] = []
let ligar: Ligador | null = null
let espera: number | undefined

function tentarLigar (): boolean {
  if (!ligar) {
    const tracker = (window as any).OpenReplay
    // antes do s.js carregar, window.OpenReplay é a fila do snippet (um array)
    if (!tracker || Array.isArray(tracker) || typeof tracker.use !== 'function') {
      return false
    }
    ligar = tracker.use(trackerVuex({
      transformer: estado => limpar(estado),
      mutationTransformer: acao => ({ type: acao.type, payload: limpar(acao.payload) }),
    })) as Ligador
  }
  for (const store of pendentes.splice(0)) {
    const plugin = ligar(store.$id)
    if (typeof plugin === 'function') {
      plugin(store)
    }
  }
  return true
}

export function openReplayPinia ({ store }: PiniaPluginContext) {
  // fora de produção o snippet não cria window.OpenReplay: não faz nada
  if (typeof window === 'undefined' || !(window as any).OpenReplay) {
    return
  }
  pendentes.push(store)
  if (tentarLigar() || espera !== undefined) {
    return
  }
  let tentativas = 0
  espera = window.setInterval(() => {
    if (tentarLigar() || ++tentativas > 60) {
      window.clearInterval(espera)
      espera = undefined
    }
  }, 1000)
}
