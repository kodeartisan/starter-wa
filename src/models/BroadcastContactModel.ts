import { Status } from '@/constants'
import db from '@/libs/db'

const success = async (id: number) => {
  return await db.broadcastContacts.update(id, {
    status: Status.SUCCESS,
    sendAt: new Date(),
  })
}

const running = async (id: number) => {
  return await db.broadcastContacts.update(id, {
    status: Status.RUNNING,
  })
}

const pending = async (id: number) => {
  return await db.broadcastContacts.update(id, {
    status: Status.PENDING,
  })
}

const failed = async (id: number, message: string | null = null) => {
  return await db.broadcastContacts.update(id, {
    status: Status.FAILED,
    error: message,
  })
}

const getAllStatusPending = async () => {
  return await db.broadcastContacts
    .where('status')
    .equals(Status.PENDING)
    .toArray()
}

const getFirstStatusPending = async () => {
  return await db.transaction(
    'rw',
    db.broadcasts,
    db.broadcastContacts,
    async () => {
      await db.broadcasts
        .where('status')
        .equals(Status.RUNNING)
        .modify({ status: Status.PENDING })
      await db.broadcastContacts
        .where('status')
        .equals(Status.RUNNING)
        .modify({ status: Status.PENDING })
      const contact = await db.broadcastContacts
        .where('status')
        .equals(Status.PENDING)
        .first()
      if (contact) {
        await db.broadcastContacts.update(contact.id, {
          status: Status.RUNNING,
        })
        console.log(`Contact ${contact.id} marked as RUNNING in transaction`)
      }
      return contact
    },
  )
}

export default {
  getAllStatusPending,
  getFirstStatusPending,
  success,
  failed,
  running,
  pending,
}
