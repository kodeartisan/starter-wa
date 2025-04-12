import packageJson from '../../package.json'

export const App = {
  HTTP: `${packageJson.name}.App.HTPP`,
}

export const Chat = {
  FIND: `${packageJson.name}.Chat.FIND`,
  OPEN_CHAT_BOTTOM: `${packageJson.name}.Chat.OPEN_CHAT_BOTTOM`,
  LIST: `${packageJson.name}.Chat.LIST`,
}

export const Contact = {
  LIST: `${packageJson.name}.Contact.LIST`,
  LIST_CONTACT_BY_COUNTRY: `${packageJson.name}.Contact.LIST_CONTACT_BY_COUNTRY`,
  IS_EXIST: `${packageJson.name}.Contact.IS_EXIST`,
}

export const Conn = {
  GET_PROFILE: `${packageJson.name}.Conn.GET_PROFILE`,
  GET_MY_USER_ID: `${packageJson.name}.Conn.GET_MY_USER_ID`,
}

export const Group = {
  ALL: `${packageJson.name}.Group.ALL`,
}

export const Send = {
  TEXT: `${packageJson.name}.Send.TEXT`,
  IMAGE: `${packageJson.name}.Send.IMAGE`,
  LOCATION: `${packageJson.name}.Send.LOCATION`,
  DOCUMENT: `${packageJson.name}.Send.DOCUMENT`,
  FILE: `${packageJson.name}.Send.FILE`,
  POLL: `${packageJson.name}.Send.POLL`,
  VCARD: `${packageJson.name}.Send.VCARD`,
}

export const Window = {
  READY: `${packageJson.name}.Window.READY`,
  SEND_BROADCAST: `${packageJson.name}.Window.SEND_BROADCAST`,
  SHOW_MODAL_MAIN: `${packageJson.name}.Window.SHOW_MODAL_MAIN`,
  SHOW_MODAL_UPGRADE: `${packageJson.name}.Window.SHOW_MODAL_UPGRADE`,
  SHOW_MODAL_ACTIVATION: `${packageJson.name}.Window.SHOW_MODAL_ACTIVATION`,
  GO_TO_HISTORY_PAGE: `${packageJson.name}.Window.GO_TO_HISTORY_PAGE`,
}
