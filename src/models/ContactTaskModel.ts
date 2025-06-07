// src/models/ContactTaskModel.ts

import db, { type ContactTask } from '@/libs/db'
import ContactActivityModel from './ContactActivityModel'

const add = async (
  contactId: number,
  title: string,
  dueDate?: Date | null,
): Promise<void> => {
  if (!contactId || !title.trim()) return

  await db.transaction(
    'rw',
    db.contactTasks,
    db.contactActivities,
    async () => {
      await db.contactTasks.add({
        contactId,
        title,
        dueDate,
        isCompleted: false,
        createdAt: new Date(),
      })
      await ContactActivityModel.add(
        contactId,
        'Task',
        `Task created: "${title}"`,
      )
    },
  )
}

const getByContactId = async (contactId: number) => {
  return await db.contactTasks
    .where({ contactId })

    .reverse()
    .toArray()
}

const update = async (
  taskId: number,
  updates: Partial<ContactTask>,
): Promise<void> => {
  await db.contactTasks.update(taskId, updates)
}

const deleteTask = async (taskId: number): Promise<void> => {
  await db.contactTasks.delete(taskId)
}

export default { add, getByContactId, update, deleteTask }
