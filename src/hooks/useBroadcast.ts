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
import { delay, generateRandomDelay } from '@/utils/util'
import dayjs from 'dayjs'
import { useRef } from 'react'

const useBroadcast = () => {
  const isProcessing = useRef(false)

  const init = async () => {
    if (isProcessing.current) {
      return
    }
    isProcessing.current = true // Acquire the processing lock.

    // This flag determines if this specific function call is responsible for releasing the lock.
    // It's set to false if the process is handed off to another function that will manage the lock.
    let shouldReleaseLock = true

    try {
      const contact = await BroadcastContactModel.getFirstStatusPending()

      // If there are no more contacts to process, exit. The 'finally' block will release the lock.
      if (!contact) {
        return
      }
      console.log(
        `Processing contact ID: ${contact.id}, Number: ${contact.number}`,
      )

      const broadcast = await BroadcastModel.get(contact.broadcastId)

      // If the broadcast record is missing, fail the contact and restart the process for the next one.
      if (!broadcast) {
        console.error(
          `Broadcast not found for contact ID: ${contact.id}, Broadcast ID: ${contact.broadcastId}`,
        )
        await BroadcastContactModel.failed(
          contact.id,
          'Broadcast record missing',
        )
        // The lock is not released here; instead, it's passed to the next recursive call.
        shouldReleaseLock = false
        await init()
        return
      }

      // If the parent broadcast is paused, stop processing. The 'finally' block will release the lock.
      if (broadcast.status === Status.PAUSED) {
        console.log(
          `Broadcast ${broadcast.id} is currently paused. Skipping init.`,
        )
        return
      }

      // Hand off to sendMessage. It will manage the lock from this point onward for this contact.
      shouldReleaseLock = false
      await sendMessage(contact, broadcast)
    } catch (error) {
      // Log any unexpected errors. The 'finally' block will handle releasing the lock.
      console.error(
        'An unexpected error occurred during broadcast initialization:',
        error,
      )
    } finally {
      // By wrapping the core logic in a try...finally block, we ensure that the processing lock
      // is always released if this function exits due to an error or a standard completion path.
      // The lock is only left active if processing is intentionally handed off to a subsequent function call.
      if (shouldReleaseLock) {
        isProcessing.current = false
      }
    }
  }

  // ++ START: Create a new function to handle the pausing logic after a message is sent.
  const checkAndApplyPause = async (broadcast: Broadcast) => {
    // Exit if the pause feature is not enabled for this specific broadcast.
    if (
      !broadcast.pauseEnabled ||
      !broadcast.pauseAfter ||
      !broadcast.pauseDuration
    ) {
      return
    }

    // Only apply pause if the broadcast is currently in a running state.
    if (broadcast.status !== Status.RUNNING) {
      return
    }

    const successCount = await db.broadcastContacts
      .where({ broadcastId: broadcast.id, status: Status.SUCCESS })
      .count()

    // Check if the number of successful messages is a multiple of the pause trigger count.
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
  // ++ END: New pause function

  const sendMessage = async (
    contact: BroadcastContact,
    broadcast: Broadcast,
  ) => {
    try {
      await setBroadcastRunning(broadcast, contact)
      await runBroadcast(broadcast, contact)
      await setBroadcastSuccess(broadcast, contact)
      // ++ START: Call the new pause check function after a message is successfully sent.
      await checkAndApplyPause(broadcast)
      // ++ END: Call pause check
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
    } finally {
      console.log(
        `Releasing lock and calling init after processing contact ID: ${contact.id}`,
      )
      isProcessing.current = false
      // ++ START: Check broadcast status again before re-initializing.
      // If it was just paused, we don't want to immediately start the next message.
      const updatedBroadcast = await BroadcastModel.get(broadcast.id)
      if (updatedBroadcast.status !== Status.PAUSED) {
        await init()
      }
      // ++ END: Check status before re-init
    }
  }

  const broadcastActions = (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    return {
      [Message.TEXT]: async () => {
        const text = await parse.text(broadcast.message, contact.number)
        console.log(`Sending TEXT to ${contact.number}`)
        return await wa.send.text(contact.number, text, {
          ...(broadcast.isTyping && {
            delay: generateRandomDelay(1000, 3000),
          }),
        })
      },
      [Message.IMAGE]: async () => {
        const file = await MediaModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending IMAGE to ${contact.number}`)
        return await wa.send.file(contact.number, file.file, {
          type: 'image',
          caption: broadcast.message.caption,
          ...(broadcast.isTyping && {
            delay: generateRandomDelay(1000, 3000),
          }),
        })
      },
      [Message.VIDEO]: async () => {
        const file = await MediaModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        console.log(`Sending VIDEO to ${contact.number}`)
        return await wa.send.file(contact.number, file.file, {
          type: 'video',
          caption: broadcast.message.caption,
          ...(broadcast.isTyping && {
            delay: generateRandomDelay(1000, 3000),
          }),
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
          caption: broadcast.message,
          ...(broadcast.isTyping && {
            delay: generateRandomDelay(1000, 3000),
          }),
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
          caption: broadcast.message,
          ...(broadcast.isTyping && {
            delay: generateRandomDelay(1000, 3000),
          }),
        })
      },
      [Message.LOCATION]: async () => {
        console.log(`Sending LOCATION to ${contact.number}`)
        return await wa.send.location(contact.number, {
          ...broadcast.message,
          ...(broadcast.isTyping && {
            delay: generateRandomDelay(1000, 3000),
          }),
        })
      },
      [Message.POLL]: async () => {
        const { name, choices } = broadcast.message
        console.log(`Sending POLL to ${contact.number}`)
        return await wa.send.poll(contact.number, name, choices, {
          ...(broadcast.isTyping && {
            delay: generateRandomDelay(1000, 3000),
          }),
        })
      },
      [Message.VCARD]: async () => {
        console.log(`Sending VCARD to ${contact.number}`)
        return await wa.send.vcard(contact.number, broadcast.message, {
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
    // ++ START: Use the dynamic delay values from the broadcast record. Fallback to old values if not set.
    const randomDelay = generateRandomDelay(
      broadcast.delayMin || 3000,
      broadcast.delayMax || 6000,
    )
    // ++ END: Use dynamic delay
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
      console.log('checkScheduled skipped: Broadcast is processing.')
      return
    }

    if (await hasRunningBroadcast()) {
      console.log('checkScheduled skipped: Found RUNNING broadcast in DB.')
      return
    }
    // ++ START: Add logic to check for and automatically resume paused broadcasts whose time is up.
    const now = new Date()
    const unpausedCount = await db.broadcasts
      .where('status')
      .equals(Status.PAUSED)
      .and((b) => b.pausedUntil! <= now)
      .modify({ status: Status.PENDING, pausedUntil: null })

    if (unpausedCount > 0) {
      console.log(`Resumed ${unpausedCount} paused broadcast(s).`)
    }
    // ++ END: Resume logic
    await db.broadcastContacts
      .where('status')
      .equals(Status.SCHEDULER)
      .and((contact) => dayjs(contact.scheduledAt).isBefore(now))
      .modify({ status: Status.PENDING })

    // This will now pick up both newly scheduled contacts and newly resumed broadcasts.
    await init()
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
    const pendingCount = await db.broadcastContacts
      .where({ broadcastId, status: Status.PENDING })
      .count()
    const runningCount = await db.broadcastContacts
      .where({ broadcastId, status: Status.RUNNING })
      .count()
    return pendingCount === 0 && runningCount === 0
  }

  const cancel = async (broadcastId: number) => {
    isProcessing.current = true
    console.log(`Attempting to cancel broadcast ID: ${broadcastId}`)

    const updatedPending = await db.broadcastContacts
      .where({ broadcastId, status: Status.PENDING })
      .modify({ status: Status.CANCELLED, error: 'Cancelled' })

    const updatedScheduled = await db.broadcastContacts
      .where({ broadcastId, status: Status.SCHEDULER })
      .modify({ status: Status.CANCELLED, error: 'Cancelled' })

    await BroadcastModel.cancel(broadcastId)
    console.log(
      `Cancelled ${updatedPending} PENDING and ${updatedScheduled} SCHEDULER contacts for broadcast ID: ${broadcastId}.`,
    )

    if (await isAllContactsDone(broadcastId)) {
      console.log(
        `Broadcast ID ${broadcastId} is fully done after cancellation.`,
      )
    } else {
      console.log(
        `Broadcast ID ${broadcastId} might still have RUNNING contacts.`,
      )
    }
    isProcessing.current = false
    await init()
  }

  const initializeBroadcaster = async () => {
    await BroadcastContactModel.resetRunningStatuses()
    await init()
  }

  return {
    init: initializeBroadcaster,
    checkScheduled,
    cancel,
  }
}

export default useBroadcast
