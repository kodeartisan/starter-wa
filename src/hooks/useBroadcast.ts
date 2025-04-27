// src/hooks/useBroadcast.ts
import { Message, Status } from '@/constants'
import type { Broadcast, BroadcastContact } from '@/libs/db'
import db from '@/libs/db'
import wa from '@/libs/wa'
import BroadcastContactModel from '@/models/BroadcastContactModel'
import BroadcastFileModel from '@/models/BroadcastFileModel'
import BroadcastModel from '@/models/BroadcastModel'
import parse from '@/utils/parse'
import throwError from '@/utils/throwError'
import { delay, generateRandomDelay, isPersonal } from '@/utils/util'
import dayjs from 'dayjs'
import _ from 'lodash'
// --- ADDED ---
import { useRef } from 'react'

// --- END ADDED ---

const useBroadcast = () => {
  // --- ADDED ---
  // Flag to prevent concurrent processing
  const isProcessing = useRef(false)
  // --- END ADDED ---

  const init = async () => {
    // --- ADDED ---
    // Prevent concurrent execution
    if (isProcessing.current) {
      console.log('Broadcast init skipped: Already processing.')
      return
    }
    isProcessing.current = true
    console.log('Broadcast init started.')
    // --- END ADDED ---

    try {
      const contact = await BroadcastContactModel.getFirstStatusPending()
      if (!contact) {
        console.log('No pending contacts found.')
        // --- MODIFIED --- Set processing to false only when no contact is found
        isProcessing.current = false
        return // Nothing to process
      }

      console.log(
        `Processing contact ID: ${contact.id}, Number: ${contact.number}`,
      )
      const broadcast = await BroadcastModel.get(contact.broadcastId)
      if (!broadcast) {
        console.error(
          `Broadcast not found for contact ID: ${contact.id}, Broadcast ID: ${contact.broadcastId}`,
        )
        await BroadcastContactModel.failed(
          contact.id,
          'Broadcast record missing',
        )
        // --- MODIFIED --- Set processing to false before potentially calling init again
        // isProcessing.current = false; // Keep it true, next init will handle it
        await init() // Try next contact
        return
      }

      await sendMessage(contact, broadcast)
    } catch (error) {
      console.error(
        'Error during broadcast initialization or processing:',
        error,
      )
      // --- ADDED --- Ensure processing flag is reset on top-level error
      isProcessing.current = false
    }
    // --- REMOVED --- No finally block needed here as it's handled within sendMessage or if no contact is found
  }

  const sendMessage = async (
    contact: BroadcastContact,
    broadcast: Broadcast,
  ) => {
    try {
      await setBroadcastRunning(broadcast, contact)

      // Optional: Add check if the group/contact still exists before sending
      // Removed the `isPersonal` check for simplicity, assuming groups are primary use case
      // if (isPersonal(contact.number)) { ... }

      await runBroadcast(broadcast, contact)
      await setBroadcastSuccess(broadcast, contact)
      console.log(`Successfully sent to contact ID: ${contact.id}`)
    } catch (error) {
      console.error(
        `Failed to send to contact ID: ${contact.id}. Error:`,
        error,
      )
      await BroadcastContactModel.failed(contact.id, error.message)
    } finally {
      // --- MODIFIED --- Always attempt to process the next message regardless of success/failure
      // Crucially, we release the lock *before* calling init again,
      // allowing the next init call to acquire it.
      console.log(
        `Releasing lock and calling init after processing contact ID: ${contact.id}`,
      )
      isProcessing.current = false
      await init() // Process the next contact
    }
  }

  // ... (broadcastActions remains the same) ...
  const broadcastActions = (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    return {
      [Message.TEXT]: async () => {
        const text = await parse.text(broadcast.message, contact.number)
        console.log(`Sending TEXT to ${contact.number}`)
        return await wa.send.text(contact.number, text, {
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.IMAGE]: async () => {
        const file = await BroadcastFileModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending IMAGE to ${contact.number}`)
        return await wa.send.file(contact.number, file.file, {
          type: 'image',
          caption: broadcast.message.caption,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.VIDEO]: async () => {
        const file = await BroadcastFileModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending VIDEO to ${contact.number}`)
        return await wa.send.file(contact.number, file.file, {
          type: 'video',
          caption: broadcast.message.caption,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.FILE]: async () => {
        const file = await BroadcastFileModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending FILE to ${contact.number}`)
        return await wa.send.file(contact.number, file.file, {
          type: 'document',
          caption: broadcast.message, // Assuming caption is the message itself for documents
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.MEDIA]: async () => {
        // Likely handles audio or auto-detect based on your setup
        const file = await BroadcastFileModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending MEDIA (auto-detect) to ${contact.number}`)
        return await wa.send.file(contact.number, file.file, {
          type: 'auto-detect', // Or specific type if known
          caption: broadcast.message, // Adjust based on how MEDIA message is stored
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.LOCATION]: async () => {
        console.log(`Sending LOCATION to ${contact.number}`)
        return await wa.send.location(contact.number, {
          ...broadcast.message, // Expects { lat, lng, name?, address?, url? }
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.POLL]: async () => {
        const { name, choices } = broadcast.message
        console.log(`Sending POLL to ${contact.number}`)
        return await wa.send.poll(contact.number, name, choices, {
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.VCARD]: async () => {
        console.log(`Sending VCARD to ${contact.number}`)
        // Assuming broadcast.message holds the contact info needed for vcard
        return await wa.send.vcard(contact.number, broadcast.message, {
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
    }
  }

  const runBroadcast = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    const randomDelay = generateRandomDelay(3000, 6000)
    console.log(
      `Waiting for ${randomDelay}ms before sending to ${contact.number}`,
    )
    await delay(randomDelay)
    const action = broadcastActions(broadcast, contact)[broadcast.type]
    if (action) {
      await action()
    } else {
      throw new Error(`Unsupported broadcast message type: ${broadcast.type}`)
    }
  }

  const checkScheduled = async () => {
    if (isProcessing.current) {
      // Don't interfere if a message is actively being sent
      console.log('checkScheduled skipped: Broadcast is processing.')
      return
    }
    // Check if there's *any* broadcast marked as RUNNING (even if isProcessing is false, DB might be slightly behind)
    if (await hasRunningBroadcast()) {
      console.log('checkScheduled skipped: Found RUNNING broadcast in DB.')
      return
    }

    const now = new Date()
    const updatedCount = await db.broadcastContacts
      .where('status')
      .equals(Status.SCHEDULER)
      .and((contact) => dayjs(contact.scheduledAt).isBefore(now))
      .modify({ status: Status.PENDING })

    if (updatedCount > 0) {
      console.log(`${updatedCount} scheduled messages moved to PENDING.`)
      await init() // Trigger processing if new pending messages exist
    }
  }

  // --- REMOVED --- No longer needed here, handled in sendMessage->finally
  // const setContactNotFound = async (...) => { ... }

  const setBroadcastSuccess = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    await BroadcastContactModel.success(contact.id)
    await checkAllContactsDone(broadcast) // Check if the whole broadcast is finished
  }

  const setBroadcastRunning = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    // Set broadcast to running only if it's not already running
    if (broadcast.status !== Status.RUNNING) {
      await BroadcastModel.running(broadcast.id)
    }
    await BroadcastContactModel.running(contact.id)
    console.log(
      `Set contact ID ${contact.id} and broadcast ID ${broadcast.id} to RUNNING`,
    )
  }

  const hasRunningBroadcast = async () => {
    const count = await db.broadcasts.where({ status: Status.RUNNING }).count()
    return count > 0
  }

  const checkAllContactsDone = async (broadcast: Broadcast) => {
    if (await isAllContactsDone(broadcast.id)) {
      console.log(
        `All contacts processed for broadcast ID: ${broadcast.id}. Setting to SUCCESS.`,
      )
      await BroadcastModel.success(broadcast.id)
    }
  }

  const isAllContactsDone = async (broadcastId: number) => {
    // A broadcast is done if there are no PENDING or RUNNING contacts left for it
    const pendingCount = await db.broadcastContacts
      .where({ broadcastId, status: Status.PENDING })
      .count()
    const runningCount = await db.broadcastContacts
      .where({ broadcastId, status: Status.RUNNING })
      .count()
    return pendingCount === 0 && runningCount === 0
  }

  const cancel = async (broadcastId: number) => {
    // --- ADDED --- Stop processing before cancelling
    isProcessing.current = true // Prevent new messages from starting while cancelling
    console.log(`Attempting to cancel broadcast ID: ${broadcastId}`)

    // Cancel pending messages
    const updatedPending = await db.broadcastContacts
      .where({ broadcastId, status: Status.PENDING })
      .modify({ status: Status.CANCELLED, error: 'Cancelled by user' })

    // Cancel scheduled messages
    const updatedScheduled = await db.broadcastContacts
      .where({ broadcastId, status: Status.SCHEDULER })
      .modify({ status: Status.CANCELLED, error: 'Cancelled by user' })

    // Note: We don't cancel RUNNING messages as they might be in the middle of sending.
    // They will either succeed or fail naturally.

    // Update the main broadcast status
    await BroadcastModel.cancel(broadcastId) // Assuming this sets status to CANCELLED

    console.log(
      `Cancelled ${updatedPending} PENDING and ${updatedScheduled} SCHEDULER contacts for broadcast ID: ${broadcastId}.`,
    )

    // Check if this cancellation makes the broadcast fully done
    if (await isAllContactsDone(broadcastId)) {
      console.log(
        `Broadcast ID ${broadcastId} is fully done after cancellation.`,
      )
    } else {
      console.log(
        `Broadcast ID ${broadcastId} might still have RUNNING contacts.`,
      )
    }

    // --- ADDED --- Release lock after cancellation
    isProcessing.current = false
    await init() // Check if there's anything else to process (from other broadcasts)
  }

  // --- ADDED --- Function to handle initialization including status reset
  const initializeBroadcaster = async () => {
    await BroadcastContactModel.resetRunningStatuses()
    await init() // Start the main processing loop
  }
  // --- END ADDED ---

  return {
    // --- MODIFIED --- Expose the new initializer
    init: initializeBroadcaster,
    // --- END MODIFIED ---
    checkScheduled,
    cancel,
  }
}

export default useBroadcast
