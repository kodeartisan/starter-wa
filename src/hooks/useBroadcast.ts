import { Message, Status } from '@/constants'
import type { Broadcast, BroadcastContact } from '@/libs/db'
import db from '@/libs/db'
import wa from '@/libs/wa'
import BroadcastContactModel from '@/models/BroadcastContactModel'
import BroadcastFileModel from '@/models/BroadcastFileModel'
import BroadcastModel from '@/models/BroadcastModel'
import parse from '@/utils/parse'
import throwError from '@/utils/throwError'
import { delay, generateRandomDelay } from '@/utils/util'
import dayjs from 'dayjs'
import _ from 'lodash'
import { useRef } from 'react'

const useBroadcast = () => {
  const isProcessing = useRef(false)

  const init = async () => {
    if (isProcessing.current) {
      return
    }
    isProcessing.current = true

    try {
      const contact = await BroadcastContactModel.getFirstStatusPending()
      if (!contact) {
        isProcessing.current = false
        return
      }

      const broadcast = await BroadcastModel.get(contact.broadcastId)
      if (!broadcast) {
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
        return await wa.send.text(contact.number, text, {
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.IMAGE]: async () => {
        const file = await BroadcastFileModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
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
        return await wa.send.file(contact.number, file.file, {
          type: 'document',
          caption: broadcast.message, // Assuming caption is the message itself for documents
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.MEDIA]: async () => {
        const file = await BroadcastFileModel.firstByBroadcastId(broadcast.id)
        if (!file) {
          throwError.mediaNotFound()
        }
        return await wa.send.file(contact.number, file.file, {
          type: 'auto-detect',
          caption: broadcast.message,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.LOCATION]: async () => {
        return await wa.send.location(contact.number, {
          ...broadcast.message,
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.POLL]: async () => {
        const { name, choices } = broadcast.message
        return await wa.send.poll(contact.number, name, choices, {
          ...(broadcast.isTyping && { delay: generateRandomDelay(1000, 3000) }),
        })
      },
      [Message.VCARD]: async () => {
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
    await delay(randomDelay)
    broadcastActions(broadcast, contact)[broadcast.type]?.()
  }

  const checkScheduled = async () => {
    if (isProcessing.current) {
      return
    }
    if (await hasRunningBroadcast()) {
      return
    }

    const now = new Date()
    const updatedCount = await db.broadcastContacts
      .where('status')
      .equals(Status.SCHEDULER)
      .and((contact) => dayjs(contact.scheduledAt).isBefore(now))
      .modify({ status: Status.PENDING })

    if (updatedCount > 0) {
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
  }

  const hasRunningBroadcast = async () => {
    const count = await db.broadcasts.where({ status: Status.RUNNING }).count()
    return count > 0
  }

  const checkAllContactsDone = async (broadcast: Broadcast) => {
    if (await isAllContactsDone(broadcast.id)) {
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
    const updatedPending = await db.broadcastContacts
      .where({ broadcastId, status: Status.PENDING })
      .modify({ status: Status.CANCELLED, error: 'Cancelled' })

    const updatedScheduled = await db.broadcastContacts
      .where({ broadcastId, status: Status.SCHEDULER })
      .modify({ status: Status.CANCELLED, error: 'Cancelled' })

    await BroadcastModel.cancel(broadcastId)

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

  const insert = () => {}

  return {
    init: initializeBroadcaster,
    checkScheduled,
    cancel,
    insert,
  }
}

export default useBroadcast
