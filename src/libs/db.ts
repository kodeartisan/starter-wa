import Dexie, { type EntityTable } from 'dexie'
import packageJson from '../../package.json'

export interface Media {
  id: number
  parentId: number
  type: string
  name: string
  file: File
  ext: string
}

export interface Broadcast {
  id: number
  type: string
  message: any
  isTyping: boolean
  isScheduler: boolean
  status: string
}

export interface BroadcastContact {
  id: number
  broadcastId: number
  number: string
  name?: string | null
  status: string
  error?: string | null
  scheduledAt?: Date | null
  sendAt?: Date | null
}

export interface BroadcastTemplate {
  id: number
  name: string
  type: string
  message: any
}

export interface BroadcastSegmentation {
  id: number
  name: string
  type: string
  numbers: string[]
}

export interface Label {
  id: number
  label: string
  value: string
  show: number
  custom: number
  numbers?: any[]
}

export interface QuickReply {
  id: number
  name: string
  type: string
  message: any
}

export interface Contact {
  id: number
  number?: string | null
  name?: string | null
}

export interface CustomField {
  id: number
  name: string
  type: string
  options?: string[]
}

export interface ContactCustomField {
  id: number
  contactId: number
  customFieldId: number
  value?: string | boolean | Date | null
}

export interface UserStatus {
  id: number
  name?: string
  type: string // StatusType
  message: any // string for TEXT, { caption?: string, fileId?: number } for IMAGE/VIDEO
  createdAt: Date
  status: string // StatusState: DRAFT, PENDING, RUNNING, POSTED, FAILED, SCHEDULER, CANCELLED
  backgroundColor?: string
  font?: number
  isScheduled?: boolean // Baru
  scheduledAt?: Date | null // Baru
  postedAt?: Date | null // Baru
}

const db = new Dexie(packageJson.name) as Dexie & {
  media: EntityTable<Media, 'id'>
  broadcasts: EntityTable<Broadcast, 'id'>
  broadcastContacts: EntityTable<BroadcastContact, 'id'>
  broadcastTemplates: EntityTable<BroadcastTemplate, 'id'>
  broadcastSegmentations: EntityTable<BroadcastSegmentation, 'id'>
  labels: EntityTable<Label, 'id'>
  quickReplies: EntityTable<QuickReply, 'id'>
  contacts: EntityTable<Contact, 'id'>
  customFields: EntityTable<CustomField, 'id'>
  contactCustomFields: EntityTable<ContactCustomField, 'id'>
  userStatuses: EntityTable<UserStatus, 'id'>
}

db.version(1).stores({
  media: '++id, parentId, type, name, file, ext',
  broadcasts: '++id, type, message, isTyping, isScheduler, status',
  broadcastContacts:
    '++id, broadcastId, number, name, status, error, scheduledAt, sendAt',
  broadcastTemplates: '++id, name, type, message',
  broadcastSegmentations: '++id, name, type, numbers',
  labels: '++id, label, value, show, custom, numbers',
  quickReplies: '++id, name, type, message',
  contacts: '++id, number, name',
  customFields: '++id, name, type',
  contactCustomFields: '++id, contactId, customFieldId, value',
  userStatuses:
    '++id, name, type, createdAt, status, backgroundColor, font, isScheduled, scheduledAt, postedAt', // Tambahkan field baru
})

export default db
