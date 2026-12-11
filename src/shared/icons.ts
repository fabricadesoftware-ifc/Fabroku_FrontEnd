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
import AppWindow from 'kubai-icons-vue/line/icons/app-window'
import Archive from 'kubai-icons-vue/line/icons/archive'
import ArrowDown from 'kubai-icons-vue/line/icons/arrow-down'
import ArrowDownToLine from 'kubai-icons-vue/line/icons/arrow-down-to-line'
import ArrowLeft from 'kubai-icons-vue/line/icons/arrow-left'
import ArrowUp from 'kubai-icons-vue/line/icons/arrow-up'
import Bell from 'kubai-icons-vue/line/icons/bell'
import BookOpen from 'kubai-icons-vue/line/icons/book-open'
import Calendar from 'kubai-icons-vue/line/icons/calendar'
import Check from 'kubai-icons-vue/line/icons/check'
import ChevronRight from 'kubai-icons-vue/line/icons/chevron-right'
import Circle from 'kubai-icons-vue/line/icons/circle'
import CircleAlert from 'kubai-icons-vue/line/icons/circle-alert'
import CircleCheck from 'kubai-icons-vue/line/icons/circle-check'
import CircleStop from 'kubai-icons-vue/line/icons/circle-stop'
import CircleX from 'kubai-icons-vue/line/icons/circle-x'
import CloudUpload from 'kubai-icons-vue/line/icons/cloud-upload'
import Copy from 'kubai-icons-vue/line/icons/copy'
import Cpu from 'kubai-icons-vue/line/icons/cpu'
import Database from 'kubai-icons-vue/line/icons/database'
import DatabaseCheck from 'kubai-icons-vue/line/icons/database-check'
import DatabasePlus from 'kubai-icons-vue/line/icons/database-plus'
import Download from 'kubai-icons-vue/line/icons/download'
import ExternalLink from 'kubai-icons-vue/line/icons/external-link'
import Eye from 'kubai-icons-vue/line/icons/eye'
import EyeOff from 'kubai-icons-vue/line/icons/eye-off'
import FileInput from 'kubai-icons-vue/line/icons/file-input'
import FileUp from 'kubai-icons-vue/line/icons/file-up'
import Flame from 'kubai-icons-vue/line/icons/flame'
import Folder from 'kubai-icons-vue/line/icons/folder'
import Folders from 'kubai-icons-vue/line/icons/folders'
import GitBranch from 'kubai-icons-vue/line/icons/git-branch'
import GitCommit from 'kubai-icons-vue/line/icons/git-commit'
import Globe from 'kubai-icons-vue/line/icons/globe'
import HardHat from 'kubai-icons-vue/line/icons/hard-hat'
import Info from 'kubai-icons-vue/line/icons/info'
import KeyRound from 'kubai-icons-vue/line/icons/key-round'
import Layers from 'kubai-icons-vue/line/icons/layers'
import LayoutDashboard from 'kubai-icons-vue/line/icons/layout-dashboard'
import Lifebuoy from 'kubai-icons-vue/line/icons/lifebuoy'
import Link from 'kubai-icons-vue/line/icons/link'
import Lock from 'kubai-icons-vue/line/icons/lock'
import LogOut from 'kubai-icons-vue/line/icons/log-out'
import MailX from 'kubai-icons-vue/line/icons/mail-x'
import MapPin from 'kubai-icons-vue/line/icons/map-pin'
import Menu from 'kubai-icons-vue/line/icons/menu'
import Minus from 'kubai-icons-vue/line/icons/minus'
import Monitor from 'kubai-icons-vue/line/icons/monitor'
import Moon from 'kubai-icons-vue/line/icons/moon'
import MoreVertical from 'kubai-icons-vue/line/icons/more-vertical'
import Pause from 'kubai-icons-vue/line/icons/pause'
import Pencil from 'kubai-icons-vue/line/icons/pencil'
import Play from 'kubai-icons-vue/line/icons/play'
import Plus from 'kubai-icons-vue/line/icons/plus'
import Rabbit from 'kubai-icons-vue/line/icons/rabbit'
import Rocket from 'kubai-icons-vue/line/icons/rocket'
import RotateCw from 'kubai-icons-vue/line/icons/rotate-cw'
import Save from 'kubai-icons-vue/line/icons/save'
import Search from 'kubai-icons-vue/line/icons/search'
import Settings from 'kubai-icons-vue/line/icons/settings'
import ShieldOff from 'kubai-icons-vue/line/icons/shield-off'
import ShieldUser from 'kubai-icons-vue/line/icons/shield-user'
import Sliders from 'kubai-icons-vue/line/icons/sliders'
import Star from 'kubai-icons-vue/line/icons/star'
import Stop from 'kubai-icons-vue/line/icons/stop'
import Sun from 'kubai-icons-vue/line/icons/sun'
import Terminal from 'kubai-icons-vue/line/icons/terminal'
import Trash from 'kubai-icons-vue/line/icons/trash'
import TriangleAlert from 'kubai-icons-vue/line/icons/triangle-alert'
import Undo from 'kubai-icons-vue/line/icons/undo-2'
import Unlink from 'kubai-icons-vue/line/icons/unlink'
import User from 'kubai-icons-vue/line/icons/user'
import UserCheck from 'kubai-icons-vue/line/icons/user-check'
import UserLock from 'kubai-icons-vue/line/icons/user-lock'
import UserX from 'kubai-icons-vue/line/icons/user-x'
import Users from 'kubai-icons-vue/line/icons/users'
import Variable from 'kubai-icons-vue/line/icons/variable'
import X from 'kubai-icons-vue/line/icons/x'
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

  // Status, telas do app, criação, admin e alertas.
  appWindow: kubai(AppWindow),
  arrowDown: kubai(ArrowDown),
  arrowUp: kubai(ArrowUp),
  calendar: kubai(Calendar),
  chevronRight: kubai(ChevronRight),
  circle: kubai(Circle),
  circleAlert: kubai(CircleAlert),
  circleCheck: kubai(CircleCheck),
  circleStop: kubai(CircleStop),
  circleX: kubai(CircleX),
  close: kubai(X),
  cloudUpload: kubai(CloudUpload),
  copy: kubai(Copy),
  database: kubai(Database),
  databaseCheck: kubai(DatabaseCheck),
  edit: kubai(Pencil),
  fileExport: kubai(FileUp),
  fileImport: kubai(FileInput),
  folders: kubai(Folders),
  gitBranch: kubai(GitBranch),
  gitCommit: kubai(GitCommit),
  globe: kubai(Globe),
  pause: kubai(Pause),
  download: kubai(Download),
  toBottom: kubai(ArrowDownToLine),
  eye: kubai(Eye),
  eyeOff: kubai(EyeOff),
  more: kubai(MoreVertical),
  redis: kubai(Flame),
  rabbit: kubai(Rabbit),
  bucket: kubai(Archive),
  layers: kubai(Layers),
  minus: kubai(Minus),
  cpu: kubai(Cpu),
  undo: kubai(Undo),
  hardHat: kubai(HardHat),
  info: kubai(Info),
  key: kubai(KeyRound),
  lifebuoy: kubai(Lifebuoy),
  link: kubai(Link),
  lock: kubai(Lock),
  mailX: kubai(MailX),
  mapPin: kubai(MapPin),
  play: kubai(Play),
  search: kubai(Search),
  settings: kubai(Settings),
  shieldOff: kubai(ShieldOff),
  sliders: kubai(Sliders),
  star: kubai(Star),
  stop: kubai(Stop),
  terminal: kubai(Terminal),
  triangleAlert: kubai(TriangleAlert),
  unlink: kubai(Unlink),
  user: kubai(User),
  userCheck: kubai(UserCheck),
  userLock: kubai(UserLock),
  userX: kubai(UserX),
  users: kubai(Users),
  variable: kubai(Variable),
}
