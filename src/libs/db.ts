// src/libs/db.ts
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
  name?: string | null
  type: string
  message: any
  isTyping: boolean
  isScheduler: boolean
  status: string
  delayMin?: number
  delayMax?: number
  pauseEnabled?: boolean
  pauseAfter?: number
  pauseDuration?: number
  pausedUntil?: Date | null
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

export interface Label {
  id: number
  label: string
  value: string
  show: number
  custom: number
  numbers?: any[]
  color?: string
  group?: string
}

export interface QuickReply {
  id: number
  name: string
  type: string
  message: any
  pinned?: number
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
  config?: any
}

export interface ContactCustomField {
  id: number
  contactId: number
  customFieldId: number
  value?: string | boolean | Date | number | null
}

export interface UserStatus {
  id: number
  name?: string
  type: string
  message: any
  createdAt: Date
  status: string
  backgroundColor?: string
  font?: number
  isScheduled?: boolean
  scheduledAt?: Date | null
  postedAt?: Date | null
  // ++ START: MODIFIED - The 'repeat' field is now an object to support custom schedules.
  // It holds the type of repetition and an optional configuration object for 'CUSTOM' types.
  repeat?: {
    type: 'NONE' | 'DAILY' | 'WEEKLY' | 'CUSTOM' | string
    config?: {
      days?: number[] // For days of the week (0=Sun, 1=Mon, ...)
      dayOfMonth?: number | null // For day of the month
    }
  } | null
  // ++ END: MODIFIED
}

export interface ContactNote {
  id: number
  contactId: number
  content: string
  createdAt: Date
}

export interface ContactActivity {
  id: number
  contactId: number
  type: 'Broadcast' | 'Quick Reply' | 'Label' | 'Note' | 'Task' | string
  description: string
  icon: string
  createdAt: Date
}

export interface ContactTask {
  id: number
  contactId: number
  title: string
  isCompleted: boolean
  dueDate?: Date | null
  createdAt: Date
}

export interface Chatbot {
  id: number
  name: string
  keywords: string[]
  type: string
  message: any
  enabled: number // [MODIFIED] Changed from boolean to number
  matchType?: string | null
  isTyping?: boolean
  delay?: number
}

export interface SegmentRule {
  id: string
  type: 'label' | 'customField' | 'task'
  sourceId: string | string[]
  sourceName: string
  operator: string
  value?: any
}

export interface Segment {
  id: number
  name: string
  description?: string
  rules: SegmentRule[]
}
export interface RecipientList {
  id: number
  name: string
  recipients: { name: string; number: string; source: string }[]
  createdAt: Date
}

const db = new Dexie(packageJson.name) as Dexie & {
  media: EntityTable<Media, 'id'>
  broadcasts: EntityTable<Broadcast, 'id'>
  broadcastContacts: EntityTable<BroadcastContact, 'id'>
  broadcastTemplates: EntityTable<BroadcastTemplate, 'id'>
  labels: EntityTable<Label, 'id'>
  quickReplies: EntityTable<QuickReply, 'id'>
  contacts: EntityTable<Contact, 'id'>
  customFields: EntityTable<CustomField, 'id'>
  contactCustomFields: EntityTable<ContactCustomField, 'id'>
  userStatuses: EntityTable<UserStatus, 'id'>
  contactNotes: EntityTable<ContactNote, 'id'>
  contactActivities: EntityTable<ContactActivity, 'id'>
  contactTasks: EntityTable<ContactTask, 'id'>
  chatbot: EntityTable<Chatbot, 'id'>
  segments: EntityTable<Segment, 'id'>
  recipientLists: EntityTable<RecipientList, 'id'>
}

db.version(1).stores({
  media: '++id, parentId, type, name, file, ext',
  broadcasts:
    '++id, name, type, message, isTyping, isScheduler, status, delayMin, delayMax, pauseEnabled, pauseAfter, pauseDuration, pausedUntil',
  broadcastContacts:
    '++id, broadcastId, number, name, status, error, scheduledAt, sendAt',
  broadcastTemplates: '++id, name, type, message',
  labels: '++id, label, value, show, custom, color, group, *numbers',
  quickReplies: '++id, name, type, message, pinned',
  contacts: '++id, &number, name',
  customFields: '++id, name, type',
  contactCustomFields: '++id, &[contactId+customFieldId], customFieldId, value',
  // ++ START: MODIFIED - The 'repeat' field in the index remains, Dexie will handle object storage.
  userStatuses:
    '++id, name, type, createdAt, status, backgroundColor, font, isScheduled, scheduledAt, postedAt, repeat',
  // ++ END: MODIFIED
  contactNotes: '++id, contactId, createdAt',
  contactActivities: '++id, contactId, createdAt',
  contactTasks: '++id, contactId, isCompleted, createdAt',
  chatbot: '++id, name, enabled, matchType, isTyping, delay, *keywords',
  segments: '++id, name',
  recipientLists: '++id, name, createdAt',
})

export default db
