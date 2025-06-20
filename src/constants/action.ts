export const App = {
  HTTP: 'App.HTPP',
  AI: 'App.AI',
}

export const Chat = {
  FIND: 'Chat.FIND',
  OPEN_CHAT_BOTTOM: 'Chat.OPEN_CHAT_BOTTOM',
  LIST: 'Chat.LIST',
  SET_CHAT_LIST: 'Chat.SET_CHAT_LIST',
  GET_ACTIVE_CHAT: 'Chat.GET_ACTIVE_CHAT',
}

export const Contact = {
  LIST: 'Contact.LIST',
  LIST_CONTACT_BY_COUNTRY: 'Contact.LIST_CONTACT_BY_COUNTRY',
  IS_EXIST: 'Contact.IS_EXIST',
}

export const Conn = {
  GET_PROFILE: 'Conn.GET_PROFILE',
  GET_MY_USER_ID: 'Conn.GET_MY_USER_ID',
}

export const Group = {
  ALL: 'Group.ALL',
}

export const Send = {
  TEXT: 'Send.TEXT',
  IMAGE: 'Send.IMAGE',
  LOCATION: 'Send.LOCATION',
  DOCUMENT: 'Send.DOCUMENT',
  FILE: 'Send.FILE',
  POLL: 'Send.POLL',
  VCARD: 'Send.VCARD',
}

export const Status = {
  SEND_TEXT_STATUS: 'Status.SEND_TEXT_STATUS',
  SEND_IMAGE_STATUS: 'Status.SEND_IMAGE_STATUS',
  SEND_VIDEO_STATUS: 'Status.SEND_VIDEO_STATUS',
}

// ++ START: ADDED AI ACTION
export const AI = {
  REWRITE_MESSAGE: 'AI.REWRITE_MESSAGE',
}

export const Window = {
  READY: 'Window.READY',
  ACTIVE_CHAT: 'Window.ACTIVE_CHAT',
  NEW_MESSAGE: 'Window.NEW_MESSAGE', // <-- THIS LINE IS ADDED
  SEND_BROADCAST: 'Window.SEND_BROADCAST',
  SHOW_MODAL_MAIN: 'Window.SHOW_MODAL_MAIN',
  SHOW_MODAL_UPGRADE: 'Window.SHOW_MODAL_UPGRADE',
  SHOW_MODAL_ACTIVATION: 'Window.SHOW_MODAL_ACTIVATION',
  SHOW_CONTACT_INFO: 'Window.SHOW_CONTACT_INFO',
  GO_TO_CONTACT_INFO: 'Window.GO_TO_CONTACT_INFO',
  GO_TO_HISTORY_PAGE: 'Window.GO_TO_HISTORY_PAGE',
  CLOSE_PAGE: 'Window.CLOSE_PAGE',
}
