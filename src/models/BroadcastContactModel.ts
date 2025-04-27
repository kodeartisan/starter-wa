// src/models/BroadcastContactModel.ts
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

// --- MODIFIED ---
// Removed the reset logic from here
const getFirstStatusPending = async () => {
  // Just fetch the first pending contact
  return await db.broadcastContacts
    .where('status')
    .equals(Status.PENDING)
    .first()
}
// --- END MODIFIED ---

// --- NEW FUNCTION ---
// Function specifically for resetting RUNNING statuses on initialization
const resetRunningStatuses = async () => {
  console.log('Resetting potentially stuck RUNNING statuses to PENDING...')
  const updatedContacts = await db.broadcastContacts
    .where('status')
    .equals(Status.RUNNING)
    .modify({ status: Status.PENDING })

  if (updatedContacts > 0) {
    // If any contacts were reset, also reset their parent broadcasts if they were RUNNING
    await db.broadcasts
      .where('status')
      .equals(Status.RUNNING)
      .modify({ status: Status.PENDING })
    console.log(
      `Reset ${updatedContacts} contacts and potentially their broadcasts.`,
    )
  } else {
    console.log('No stuck RUNNING statuses found.')
  }
}
// --- END NEW FUNCTION ---

export default {
  getAllStatusPending,
  getFirstStatusPending,
  success,
  failed,
  running,
  pending,
  // --- ADDED ---
  resetRunningStatuses,
  // --- END ADDED ---
}
