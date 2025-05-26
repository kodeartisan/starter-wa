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

const db = new Dexie(packageJson.name) as Dexie & {
  media: EntityTable<Media, 'id'>
  broadcasts: EntityTable<Broadcast, 'id'>
  broadcastContacts: EntityTable<BroadcastContact, 'id'>
  broadcastTemplates: EntityTable<BroadcastTemplate, 'id'>
  broadcastSegmentations: EntityTable<BroadcastSegmentation, 'id'>
  labels: EntityTable<Label, 'id'>
  quickReplies: EntityTable<QuickReply, 'id'>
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
})

export default db
