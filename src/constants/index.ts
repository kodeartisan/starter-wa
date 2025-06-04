// src/constants/index.ts
export * as Action from './action'
export * as Setting from './setting'

export const Page = {
  HOME: 'HOME',
  BROADCAST: 'BROADCAST',
  BROADCAST_CONTACT: 'BROADCAST_CONTACT',
  BROADCAST_GROUP: 'BROADCAST_GROUP',
  BROADCAST_TEMPLATE: 'BROADCAST_TEMPLATE',
  BROADCAST_SEGMENTATION: 'BROADCAST_SEGMENTATION',
  BROADCAST_HISTORY: 'BROADCAST_HISTORY',
  STATUS: 'STATUS', // Existing
  DIRECT_CHAT: 'DIRECT_CHAT',
  QUICK_REPLY: 'QUICK_REPLY',
  MY_CONTACT: 'MY_CONTACT',
  CONTACT_INFO: 'CONTACT_INFO',
  PRIVACY: 'PRIVACY',
  TOOL: 'TOOL',
  FAQ: 'FAQ',
  EXPORT: 'EXPORT',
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

// Add new StatusType
export const StatusType = {
  TEXT: 'TEXT_STATUS',
  IMAGE: 'IMAGE_STATUS',
  VIDEO: 'VIDEO_STATUS',
}

export const Account = {
  BUSINESS: 'business',
  PERSONAL: 'personal',
}

export const Media = {
  BROADCAST: 'BROADCAST',
  BROADCAST_TEMPLATE: 'BROADCAST_TEMPLATE',
  QUICK_REPLY: 'QUICK_REPLY',
  STATUS_CONTENT: 'STATUS_CONTENT', // New media type for statuses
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
  // Add status states for user-created statuses if needed (e.g., DRAFT, POSTED)
  DRAFT: 'DRAFT',
  POSTED: 'POSTED',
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

export const FilterChatListType = {
  ALL: 'all',
  CUSTOM: 'custom',
  UNREAD: 'unread',
  PERSONAL: 'personal',
  NON_CONTACT: 'non_contact',
  GROUP: 'group',
  FAVORITES: 'favorites',
  CONTACT: 'contact',
  BUSINESS: 'business',
  BROADCAST: 'broadcast',
  LABELS: 'labels',
  ASSIGNED_TO_YOU: 'assigned_to_you',
}
