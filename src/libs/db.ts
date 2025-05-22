import Dexie, { type EntityTable } from 'dexie'
import packageJson from '../../package.json'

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

export interface BroadcastFile {
  id: number
  parentId: number
  type: string
  name: string
  file: File
  ext: string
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
  show: boolean
  custom: boolean
  numbers: []
}

const db = new Dexie(packageJson.name) as Dexie & {
  broadcasts: EntityTable<Broadcast, 'id'>
  broadcastContacts: EntityTable<BroadcastContact, 'id'>
  broadcastFiles: EntityTable<BroadcastFile, 'id'>
  broadcastTemplates: EntityTable<BroadcastTemplate, 'id'>
  broadcastSegmentations: EntityTable<BroadcastSegmentation, 'id'>
  labels: EntityTable<Label, 'id'>
}

db.version(1).stores({
  broadcasts: '++id, type, message, isTyping, isScheduler, status',
  broadcastContacts:
    '++id, broadcastId, number, name, status, error, scheduledAt, sendAt',
  broadcastFiles: '++id, parentId, type, name, file, ext',
  broadcastTemplates: '++id, name, type, message',
  broadcastSegmentations: '++id, name, type, numbers',
  labels: '++id, label, value, show, custom, numbers',
})

export default db
