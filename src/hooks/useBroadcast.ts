import { Message, Status } from '@/constants'
import type { Broadcast, BroadcastContact } from '@/libs/db'
import db from '@/libs/db'
import wa from '@/libs/wa'
import BroadcastContactModel from '@/models/BroadcastContactModel'
import BroadcastModel from '@/models/BroadcastModel'
import ContactActivityModel from '@/models/ContactActivityModel'
import MediaModel from '@/models/MediaModel'
import parse from '@/utils/parse'
import throwError from '@/utils/throwError'
// ++ ADDED: Import the toast utility for user feedback.
import toast from '@/utils/toast'
import { delay, generateRandomDelay } from '@/utils/util'
import dayjs from 'dayjs'
import { useRef } from 'react'

/**
 * @hook useBroadcast
 * @description A hook to manage the entire broadcast queue processing logic.
 * It uses a state machine ('IDLE', 'PROCESSING') to prevent concurrent runs
 * and processes pending messages in a linear loop rather than through recursion.
 */
const useBroadcast = () => {
  // A state machine to manage the processing state, preventing race conditions.
  // 'IDLE': The processor is not running.
  // 'PROCESSING': The processor is actively working on the queue.
  const processingState = useRef<'IDLE' | 'PROCESSING'>('IDLE')

  /**
   * @description The main processing loop for the broadcast queue.
   * This function checks for any available work and processes one contact at a time.
   * It's designed to be called periodically and will exit if another process is already running.
   */
  const processBroadcastQueue = async () => {
    // 1. Acquire Lock: If a broadcast process is already running, exit immediately.
    if (processingState.current === 'PROCESSING') {
      console.log('Broadcast processor is already running. Skipping.')
      return
    }
    processingState.current = 'PROCESSING'
    console.log('Broadcast processor started.')

    try {
      // 2. Main Loop: Continuously process contacts as long as there are items in the queue.
      // The loop will break internally if no more pending contacts are found.
      while (true) {
        const contact = await BroadcastContactModel.getFirstStatusPending()

        // If no pending contacts are found, exit the loop.
        if (!contact) {
          console.log('No pending contacts to process. Processor going idle.')
          break
        }

        console.log(
          `Processing contact ID: ${contact.id}, Number: ${contact.number}`,
        )
        const broadcast = await BroadcastModel.get(contact.broadcastId)

        // If the parent broadcast is missing or paused, handle it and continue to the next iteration.
        if (!broadcast || broadcast.status === Status.PAUSED) {
          if (!broadcast) {
            console.error(
              `Broadcast not found for contact ID: ${contact.id}. Failing contact.`,
            )
            await BroadcastContactModel.failed(
              contact.id,
              'Broadcast record missing',
            )
          } else {
            console.log(
              `Broadcast ${broadcast.id} is paused. Skipping contact ${contact.id}.`,
            )
          }
          // Use a small delay to prevent a tight, resource-intensive loop if the top item is stuck.
          await delay(1000)
          continue // Move to the next iteration of the while loop.
        }

        // 3. Process the Contact: Send the message and update statuses.
        try {
          await setBroadcastRunning(broadcast, contact)
          await runBroadcast(broadcast, contact)
          await setBroadcastSuccess(broadcast, contact)
          await checkAndApplyPause(broadcast) // Check if the campaign should pause after this send.
          const contactRecord = await db.contacts
            .where({ number: contact.number })
            .first()
          if (contactRecord?.id) {
            await ContactActivityModel.add(
              contactRecord.id,
              'Broadcast',
              `Sent broadcast: "${broadcast.name || 'Untitled'}"`,
            )
          }
          console.log(`Successfully sent to contact ID: ${contact.id}`)
        } catch (error: any) {
          console.error(
            `Failed to send to contact ID: ${contact.id}. Error:`,
            error,
          )
          await BroadcastContactModel.failed(contact.id, error.message)
        }
      } // End of while loop
    } catch (e) {
      console.error(
        'An unexpected error occurred in the broadcast processor:',
        e,
      )
    } finally {
      // 4. Release Lock: Once the queue is empty or an error occurs, set state to IDLE.
      console.log('Broadcast processor finished. Releasing lock.')
      processingState.current = 'IDLE'
    }
  }

  /**
   * @description Checks if a broadcast needs to pause based on its settings after a message is sent.
   * @param {Broadcast} broadcast - The parent broadcast record.
   */
  const checkAndApplyPause = async (broadcast: Broadcast) => {
    if (
      !broadcast.pauseEnabled ||
      !broadcast.pauseAfter ||
      !broadcast.pauseDuration
    ) {
      return
    }

    if (broadcast.status !== Status.RUNNING) {
      return
    }

    const successCount = await db.broadcastContacts
      .where({ broadcastId: broadcast.id, status: Status.SUCCESS })
      .count()

    if (successCount > 0 && successCount % broadcast.pauseAfter === 0) {
      const pausedUntil = dayjs()
        .add(broadcast.pauseDuration, 'minutes')
        .toDate()
      await db.broadcasts.update(broadcast.id, {
        status: Status.PAUSED,
        pausedUntil: pausedUntil,
      })
      console.log(
        `Broadcast ${broadcast.id} paused for ${broadcast.pauseDuration} minutes. Will resume after ${pausedUntil}.`,
      )
    }
  }

  const broadcastActions = (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    return {
      [Message.TEXT]: async () => {
        const text = await parse.text(
          broadcast.message as string,
          contact.number,
        )
        console.log(`Sending TEXT to ${contact.number}`)
        return await wa.send.text(contact.number, text, {
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.IMAGE]: async () => {
        const file = await MediaModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending IMAGE to ${contact.number}`)
        const message = broadcast.message as { caption?: string }
        return await wa.send.file(contact.number, file.file, {
          type: 'image',
          caption: message.caption,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.VIDEO]: async () => {
        const file = await MediaModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending VIDEO to ${contact.number}`)
        const message = broadcast.message as { caption?: string }
        return await wa.send.file(contact.number, file.file, {
          type: 'video',
          caption: message.caption,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.FILE]: async () => {
        const file = await MediaModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending FILE to ${contact.number}`)
        return await wa.send.file(contact.number, file.file, {
          type: 'document',
          caption: broadcast.message as string,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.MEDIA]: async () => {
        const file = await MediaModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending MEDIA (auto-detect) to ${contact.number}`)
        return await wa.send.file(contact.number, file.file, {
          type: 'auto-detect',
          caption: broadcast.message as string,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.LOCATION]: async () => {
        console.log(`Sending LOCATION to ${contact.number}`)
        const message = broadcast.message as any
        return await wa.send.location(contact.number, {
          ...message,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.POLL]: async () => {
        const { name, choices } = broadcast.message as any
        console.log(`Sending POLL to ${contact.number}`)
        return await wa.send.poll(contact.number, name, choices, {
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.VCARD]: async () => {
        console.log(`Sending VCARD to ${contact.number}`)
        return await wa.send.vcard(contact.number, broadcast.message as any[], {
          ...(broadcast.isTyping && {
            delay: generateRandomDelay(1000, 3000),
          }),
        })
      },
    }
  }

  const runBroadcast = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    const randomDelay = generateRandomDelay(
      broadcast.delayMin || 3000,
      broadcast.delayMax || 6000,
    )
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

  /**
   * @description Checks for scheduled items that are due and resumes paused campaigns.
   * It then triggers the main processing queue.
   */
  const checkScheduled = async () => {
    const now = new Date()

    // Resume any paused broadcasts where the pause time has elapsed.
    const unpausedCount = await db.broadcasts
      .where('status')
      .equals(Status.PAUSED)
      .and((b) => b.pausedUntil! <= now)
      .modify({ status: Status.PENDING, pausedUntil: null })

    if (unpausedCount > 0) {
      console.log(`Resumed ${unpausedCount} paused broadcast(s).`)
    }

    // Mark any scheduled contacts as 'PENDING' if their scheduled time has passed.
    await db.broadcastContacts
      .where('status')
      .equals(Status.SCHEDULER)
      .and((contact) => dayjs(contact.scheduledAt).isBefore(now))
      .modify({ status: Status.PENDING })

    // Trigger the main processing loop to handle any newly available items.
    await processBroadcastQueue()
  }

  const setBroadcastSuccess = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    await BroadcastContactModel.success(contact.id)
    await checkAllContactsDone(broadcast)
  }

  const setBroadcastRunning = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    if (broadcast.status !== Status.RUNNING) {
      await BroadcastModel.running(broadcast.id)
    }
    await BroadcastContactModel.running(contact.id)
    console.log(
      `Set contact ID ${contact.id} and broadcast ID ${broadcast.id} to RUNNING`,
    )
  }

  const checkAllContactsDone = async (broadcast: Broadcast) => {
    if (await isAllContactsDone(broadcast.id)) {
      console.log(
        `All contacts processed for broadcast ID: ${broadcast.id}. Setting to SUCCESS.`,
      )
      await BroadcastModel.success(broadcast.id)
      // ++ ADDED: Notify the user when the entire broadcast campaign is complete.
      toast.success(
        `Broadcast "${broadcast.name || 'Untitled'}" has been completed.`,
      )
    }
  }

  const isAllContactsDone = async (broadcastId: number) => {
    const pendingCount = await db.broadcastContacts
      .where({ broadcastId, status: Status.PENDING })
      .count()
    const runningCount = await db.broadcastContacts
      .where({ broadcastId, status: Status.RUNNING })
      .count()

    return pendingCount === 0 && runningCount === 0
  }

  /**
   * @description Cancels a running or scheduled broadcast.
   * @param {number} broadcastId - The ID of the broadcast to cancel.
   */
  const cancel = async (broadcastId: number) => {
    // Wait for any ongoing message send to complete to avoid race conditions.
    while (processingState.current === 'PROCESSING') {
      console.log(`Cancel waiting for current process to finish...`)
      await delay(200)
    }

    // Acquire lock to perform cancellation.
    processingState.current = 'PROCESSING'
    console.log(`Attempting to cancel broadcast ID: ${broadcastId}`)
    try {
      const updatedPending = await db.broadcastContacts
        .where({ broadcastId, status: Status.PENDING })
        .modify({ status: Status.CANCELLED, error: 'Cancelled by user' })

      const updatedScheduled = await db.broadcastContacts
        .where({ broadcastId, status: Status.SCHEDULER })
        .modify({ status: Status.CANCELLED, error: 'Cancelled by user' })

      await BroadcastModel.cancel(broadcastId)
      console.log(
        `Cancelled ${updatedPending} PENDING and ${updatedScheduled} SCHEDULER contacts for broadcast ID: ${broadcastId}.`,
      )
    } catch (e) {
      console.error(`Error during cancellation of broadcast ${broadcastId}:`, e)
    } finally {
      // Release lock
      processingState.current = 'IDLE'
    }
  }

  /**
   * @description Resets any 'stuck' running statuses on startup and kicks off the queue.
   */
  const initializeBroadcaster = async () => {
    await BroadcastContactModel.resetRunningStatuses()
    await processBroadcastQueue()
  }

  return {
    init: initializeBroadcaster,
    checkScheduled,
    cancel,
  }
}

export default useBroadcast
