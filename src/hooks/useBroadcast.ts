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
import { useRef } from 'react'

const useBroadcast = () => {
  const isProcessing = useRef(false)

  const init = async () => {
    if (isProcessing.current) {
      console.log('Broadcast init skipped: Already processing.')
      return
    }
    isProcessing.current = true
    console.log('Broadcast init started.')

    try {
      const contact = await BroadcastContactModel.getFirstStatusPending()
      if (!contact) {
        console.log('No pending contacts found.')
        isProcessing.current = false
        return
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
        await init()
        return
      }

      await sendMessage(contact, broadcast)
    } catch (error) {
      console.error(
        'Error during broadcast initialization or processing:',
        error,
      )
      isProcessing.current = false
    }
  }

  const sendMessage = async (
    contact: BroadcastContact,
    broadcast: Broadcast,
  ) => {
    try {
      await setBroadcastRunning(broadcast, contact)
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
      console.log(
        `Releasing lock and calling init after processing contact ID: ${contact.id}`,
      )
      isProcessing.current = false
      await init()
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
      console.log('checkScheduled skipped: Broadcast is processing.')
      return
    }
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
      await init()
    }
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
