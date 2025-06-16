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
  color?: string // ++ ADDED: For label color coding
  group?: string // ++ ADDED: For grouping labels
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
  // ++ START: ADDED - New field for status repetition.
  repeat?: 'NONE' | 'DAILY' | 'WEEKLY' // ++ END: ADDED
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
  enabled: boolean
  matchType?: string | null // To control keyword matching logic
  // ++ START: ADDED - New fields for typing effect and delay.
  isTyping?: boolean
  delay?: number // ++ END: ADDED
}

export interface SegmentRule {
  id: string // Unique ID for React keys
  type: 'label' | 'customField' | 'task'
  sourceId: string | string[] // Can be a single ID (for customField) or an array of IDs (for label)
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

// ++ ADDED: Interface for saved recipient lists.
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
  // ++ ADDED: recipientLists table to the Dexie interface.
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
  // ++ START: MODIFIED - Added 'repeat' to the userStatuses index for querying.
  userStatuses:
    '++id, name, type, createdAt, status, backgroundColor, font, isScheduled, scheduledAt, postedAt, repeat', // ++ END: MODIFIED
  contactNotes: '++id, contactId, createdAt',
  contactActivities: '++id, contactId, createdAt',
  contactTasks: '++id, contactId, isCompleted, createdAt',
  // ++ START: MODIFIED - Added isTyping and delay to the chatbot table index.
  chatbot: '++id, name, enabled, matchType, isTyping, delay, *keywords', // ++ END: MODIFIED
  segments: '++id, name',
  // ++ ADDED: schema for the new recipientLists table.
  recipientLists: '++id, name, createdAt',
})

export default db
