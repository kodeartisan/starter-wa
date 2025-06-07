// src/models/ContactNoteModel.ts

import db from '@/libs/db'
import ContactActivityModel from './ContactActivityModel'

const add = async (contactId: number, content: string): Promise<void> => {
  if (!contactId || !content.trim()) return

  await db.transaction(
    'rw',
    db.contactNotes,
    db.contactActivities,
    async () => {
      await db.contactNotes.add({
        contactId,
        content,
        createdAt: new Date(),
      })
      await ContactActivityModel.add(
        contactId,
        'Note',
        `Note added: "${content.substring(0, 50)}..."`,
      )
    },
  )
}

const getByContactId = async (contactId: number) => {
  return await db.contactNotes
    .where({ contactId })

    .reverse()
    .toArray()
}

export default { add, getByContactId }
