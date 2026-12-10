/**
 * Ícones Kubai (https://icons.kubai.design) da navegação e das ações principais.
 *
 * Cada ícone vira um componente que o Vuetify aceita onde aceitaria "mdi-...":
 * `:prepend-icon="icons.folder"`, `<v-icon :icon="icons.bell" />`. O SVG mede 1em, então
 * tamanho e cor continuam vindo do v-icon (size, color, classes de texto), como antes.
 *
 * Usa a coleção "line" (traço, grade 24), a mais próxima dos ícones outline do MDI.
 * Import profundo (um arquivo por ícone) para o dev server não carregar o índice inteiro.
 */
import type { KubaiIconComponent, KubaiIconProps } from 'kubai-icons-vue'
import type { FunctionalComponent } from 'vue'
import ArrowLeft from 'kubai-icons-vue/line/icons/arrow-left'
import Bell from 'kubai-icons-vue/line/icons/bell'
import BookOpen from 'kubai-icons-vue/line/icons/book-open'
import Check from 'kubai-icons-vue/line/icons/check'
import DatabasePlus from 'kubai-icons-vue/line/icons/database-plus'
import ExternalLink from 'kubai-icons-vue/line/icons/external-link'
import Folder from 'kubai-icons-vue/line/icons/folder'
import LayoutDashboard from 'kubai-icons-vue/line/icons/layout-dashboard'
import LogOut from 'kubai-icons-vue/line/icons/log-out'
import Menu from 'kubai-icons-vue/line/icons/menu'
import Monitor from 'kubai-icons-vue/line/icons/monitor'
import Moon from 'kubai-icons-vue/line/icons/moon'
import Plus from 'kubai-icons-vue/line/icons/plus'
import Rocket from 'kubai-icons-vue/line/icons/rocket'
import RotateCw from 'kubai-icons-vue/line/icons/rotate-cw'
import Save from 'kubai-icons-vue/line/icons/save'
import ShieldUser from 'kubai-icons-vue/line/icons/shield-user'
import Sun from 'kubai-icons-vue/line/icons/sun'
import Trash from 'kubai-icons-vue/line/icons/trash'
import { h, markRaw } from 'vue'

/** Ícone pronto para props de ícone do Vuetify (prepend-icon, icon...). */
export type AppIcon = FunctionalComponent

function kubai (icon: KubaiIconComponent, props: KubaiIconProps = {}): AppIcon {
  // trigger 'auto': a animação do ícone toca ao passar o mouse no botão ou item inteiro.
  const wrapped: AppIcon = (_, { attrs }) =>
    h(icon, { size: '1em', trigger: 'auto', ...props, ...attrs })
  return markRaw(wrapped)
}

export const icons = {
  // Navegação. A versão "fill" marca a seção ativa, como os ícones preenchidos do MDI faziam.
  dashboard: kubai(LayoutDashboard),
  dashboardActive: kubai(LayoutDashboard, { variant: 'fill' }),
  folder: kubai(Folder),
  folderActive: kubai(Folder, { variant: 'fill' }),
  admin: kubai(ShieldUser),
  adminActive: kubai(ShieldUser, { variant: 'fill' }),
  docs: kubai(BookOpen),
  logout: kubai(LogOut),
  menu: kubai(Menu),
  bell: kubai(Bell),
  back: kubai(ArrowLeft),

  // Menu de tema.
  sun: kubai(Sun),
  moon: kubai(Moon),
  monitor: kubai(Monitor),
  check: kubai(Check),

  // Ações principais.
  add: kubai(Plus),
  deploy: kubai(Rocket),
  addDatabase: kubai(DatabasePlus),
  save: kubai(Save),
  restart: kubai(RotateCw),
  openExternal: kubai(ExternalLink),
  delete: kubai(Trash),
}
