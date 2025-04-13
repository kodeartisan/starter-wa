export * as Action from './action'
export * as Setting from './setting'

export const Page = {
  CONTACT: 'Page.CONTACT',
  CHAT: 'Page.CHAT',
  GROUP: 'Page.GROUP',
  SETTING: 'Page.SETTING',
  FAQ: 'FAQ',
  PROFILE: 'PROFILE',
  UPGRADE: 'UPGRADE',
  ACTIVATE: 'ACTIVATE',
}

export const Message = {
  TEXT: 'TEXT',
  MEDIA: 'MEDIA',
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
  AUDIO: 'AUDIO',
  FILE: 'FILE',
  LOCATION: 'LOCATION',
  VCARD: 'VCARD',
  BUTTON: 'BUTTON',
  LIST: 'LIST',
  POLL: 'POLL',
}

export const Account = {
  BUSINESS: 'business',
  PERSONAL: 'personal',
}

export const BroadcastFile = {
  BROADCAST: 'BROADCAST',
  TEMPLATE: 'TEMPLATE',
}

export const Status = {
  SUCCESS: 'SUCCESS',
  IDLE: 'IDLE',
  PENDING: 'PENDING',
  FAILED: 'FAILED',
  RUNNING: 'RUNNING',
  SCHEDULER: 'SCHEDULER',
  CANCELLED: 'CANCELLED',
  PAUSED: 'PAUSED',
}

export const SaveAs = {
  CSV: 'SAVE_AS_CSV',
  EXCEL: 'SAVE_AS_EXCEL',
  PDF: 'SAVE_AS_PDF',
  JSON: 'SAVE_AS_JSON',
  MARKDOWN: 'SAVE_AS_MARKDOWN',
  HTML: 'SAVE_AS_HTML',
  VCARD: 'SAVE_AS_VCARD',
}

export const ContactType = {
  ALL: 'CONTACT_TYPE_ALL',
  SAVED_CONTACTS: 'CONTACT_TYPE_SAVED_CONTACTS',
  UNSAVED_CONTACTS: 'CONTACT_TYPE_UNSAVED_CONTACTS',
}

export const AccountType = {
  ALL: 'ACCOUNT_TYPE_ALL',
  PERSONAL: 'ACCOUNT_TYPE_PERSONAL',
  BUSINESS: 'ACCOUNT_TYPE_BUSINESS',
}

export const MessageType = {
  ALL: 'MESSAGE_TYPE_ALL',
  HAVE_UNREAD_MESSAGES: 'MESSAGE_TYPE_HAVE_UNREAD_MESSAGES',
  NO_UNREAD_MESSAGES: 'MESSAGE_TYPE_NO_UNREAD_MESSAGES',
}
