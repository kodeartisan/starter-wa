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

// Mekanisme lock untuk mencegah race condition
let isProcessing = false

const useBroadcast = () => {
  const init = async () => {
    if (isProcessing) {
      console.log('Broadcast init skipped: another process is running')
      return
    }
    isProcessing = true
    try {
      const contact = await BroadcastContactModel.getFirstStatusPending()
      if (!contact) {
        console.log('No pending contacts found')
        return
      }
      console.log(
        `Processing contact ${contact.id} for broadcast ${contact.broadcastId}`,
      )
      const broadcast = await BroadcastModel.get(contact.broadcastId)
      await sendMessage(contact, broadcast)
    } catch (error) {
      console.error('Error in init:', error)
    } finally {
      isProcessing = false
    }
  }

  const sendMessage = async (
    contact: BroadcastContact,
    broadcast: Broadcast,
  ) => {
    try {
      // Perbarui status segera dalam transaksi
      await db.transaction(
        'rw',
        db.broadcasts,
        db.broadcastContacts,
        async () => {
          await BroadcastContactModel.running(contact.id)
          await BroadcastModel.running(broadcast.id)
        },
      )
      console.log(`Contact ${contact.id} set to RUNNING`)

      if (isPersonal(contact.number)) {
        const isContactExist = await wa.contact.isExist(
          `${contact.number}@c.us`,
        )
        console.log(`Contact ${contact.number} exists: ${isContactExist}`)
        if (!isContactExist) {
          await setContactNotFound(broadcast, contact)
          return
        }
      }
      await runBroadcast(broadcast, contact)
      await setBroadcastSuccess(broadcast, contact)
    } catch (error) {
      console.error(`Error sending message to contact ${contact.id}:`, error)
      await BroadcastContactModel.failed(contact.id, error.message)
      await delay(1000) // Penundaan sebelum init ulang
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
          caption: broadcast.message,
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
    // Validasi status sebelum mengirim
    const currentContact = await db.broadcastContacts.get(contact.id)
    if (currentContact.status !== Status.RUNNING) {
      console.log(
        `Contact ${contact.id} skipped: status is ${currentContact.status}`,
      )
      return
    }
    console.log(`Running broadcast for contact ${contact.id}`)
    await delay(generateRandomDelay(3000, 6000))
    await broadcastActions(broadcast, contact)[broadcast.type]?.()
  }

  const checkScheduled = async () => {
    if (await hasRunningBroadcast()) {
      console.log('Scheduled check skipped: running broadcast detected')
      return
    }
    const now = new Date()
    await db.broadcastContacts
      .where('status')
      .equals(Status.SCHEDULER)
      .and((contact) => dayjs(contact.scheduledAt).isBefore(now))
      .modify({ status: Status.PENDING })
    console.log('Checked scheduled contacts')
    await init()
  }

  const setContactNotFound = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    await BroadcastContactModel.failed(contact.id, 'Contact not exist')
    await checkAllContactsDone(broadcast)
    await init()
  }

  const setBroadcastSuccess = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    await BroadcastContactModel.success(contact.id)
    await checkAllContactsDone(broadcast)
    await init()
  }

  const setBroadcastRunning = async (
    broadcast: Broadcast,
    contact: BroadcastContact,
  ) => {
    await BroadcastModel.running(broadcast.id)
    await BroadcastContactModel.running(contact.id)
  }

  const hasRunningBroadcast = async () => {
    const data = await db.broadcasts.where({ status: Status.RUNNING }).toArray()
    return !!data.length
  }

  const checkAllContactsDone = async (broadcast: Broadcast) => {
    if (await isAllContactsDone(broadcast.id)) {
      await BroadcastModel.success(broadcast.id)
    }
  }

  const isAllContactsDone = async (broadcastId: number) => {
    const data =
      (await db.broadcastContacts
        .where({ broadcastId, status: Status.PENDING })
        .toArray()) ?? []
    return data.length === 0
  }

  const cancel = async (broadcastId: number) => {
    await db.broadcastContacts
      .where({ broadcastId, status: Status.PENDING })
      .modify({ status: Status.FAILED, error: 'Cancelled' })
  }

  return {
    init,
    checkScheduled,
    cancel,
  }
}

export default useBroadcast
