// LGPD: versão dos termos de uso (/regras) e da política de privacidade (/privacidade).
// Tem que ser a mesma de TERMOS_VERSAO no backend: ao mudar o texto, suba as duas e
// todo mundo aceita de novo.
export const TERMOS_VERSAO = '2026-12'
export const TERMOS_ATUALIZADO_EM = '08/12/2026'
// Contato para dúvidas e pedidos sobre dados pessoais.
export const CONTATO_PRIVACIDADE = 'fabricadesoftware.araquari@ifc.edu.br'

export interface LegalSection {
  title: string
  intro?: string
  items: string[]
}
