// src/hooks/useStatusScheduler.ts
import { Media, Status as StatusState, StatusType } from '@/constants'
import db, { type Media as MediaRecord, type UserStatus } from '@/libs/db'
import wa from '@/libs/wa' // Asumsi wa.status sudah ada dan berfungsi
import { delay, generateRandomDelay } from '@/utils/util'
import dayjs from 'dayjs'
import _ from 'lodash'
import { useRef } from 'react'

const useStatusScheduler = () => {
  const isProcessing = useRef(false)

  const initializeScheduler = async () => {
    console.log('Initializing Status Scheduler...')
    // Reset status RUNNING yang mungkin macet menjadi PENDING
    const stuckStatuses = await db.userStatuses
      .where('status')
      .equals(StatusState.RUNNING)
      .modify({ status: StatusState.PENDING })
    if (stuckStatuses > 0) {
      console.log(`Reset ${stuckStatuses} stuck RUNNING statuses to PENDING.`)
    }
    await checkScheduled() // Langsung cek jadwal setelah inisialisasi
  }

  const checkScheduled = async () => {
    if (isProcessing.current) {
      console.log('StatusScheduler: checkScheduled skipped, processing busy.')
      return
    }
    console.log('StatusScheduler: Checking for scheduled statuses...')
    const now = new Date()
    const dueScheduled = await db.userStatuses
      .where('status')
      .equals(StatusState.SCHEDULER)
      .and(
        (status) =>
          dayjs(status.scheduledAt).isBefore(now) ||
          dayjs(status.scheduledAt).isSame(now),
      )
      .modify({ status: StatusState.PENDING })

    if (dueScheduled > 0) {
      console.log(
        `StatusScheduler: Found ${dueScheduled} scheduled statuses due. Changed to PENDING.`,
      )
    }
    await init() // Coba proses status PENDING
  }

  const init = async () => {
    if (isProcessing.current) {
      console.log('StatusScheduler: init skipped, already processing.')
      return
    }
    isProcessing.current = true
    console.log('StatusScheduler: Looking for PENDING status...')

    try {
      const statusToPost = await db.userStatuses
        .where('status')
        .equals(StatusState.PENDING)
        .first()

      if (!statusToPost) {
        console.log('StatusScheduler: No PENDING status found.')
        isProcessing.current = false
        return
      }

      console.log(
        `StatusScheduler: Processing status ID: ${statusToPost.id}, Name: ${statusToPost.name || 'Unnamed'}`,
      )
      await postStatus(statusToPost)
    } catch (error) {
      console.error('StatusScheduler: Error during init or posting:', error)
      // Jika error terjadi di sini, pastikan status tidak terjebak
      // Mungkin perlu menandai status sebagai FAILED jika error tidak tertangani di postStatus
    } finally {
      // Penting untuk memastikan init dipanggil lagi untuk item berikutnya jika ada
      // Namun, ini sudah ditangani di dalam postStatus.
      // Jika postStatus melempar error sebelum selesai, isProcessing mungkin perlu di-reset di sini juga.
      // Untuk sekarang, asumsikan postStatus akan handle reset isProcessing.
      // Jika init() keluar karena !statusToPost, maka isProcessing di-set false.
    }
  }

  const postStatus = async (status: UserStatus) => {
    try {
      await db.userStatuses.update(status.id, { status: StatusState.RUNNING })
      console.log(`StatusScheduler: Status ID ${status.id} set to RUNNING.`)

      await delay(generateRandomDelay(1000, 3000)) // Delay acak sebelum mengirim

      let result: any
      if (status.type === StatusType.TEXT) {
        result = await wa.status.sendTextStatus(status.message as string, {
          backgroundColor: status.backgroundColor,
          font: status.font,
        })
      } else if (
        (status.type === StatusType.IMAGE ||
          status.type === StatusType.VIDEO) &&
        (status.message as any)?.fileId
      ) {
        const media: MediaRecord | undefined = await db.media.get(
          (status.message as any).fileId,
        )
        if (!media || !media.file) {
          throw new Error(
            `Media file not found for status ID: ${status.id}, fileId: ${(status.message as any).fileId}`,
          )
        }
        const caption = (status.message as { caption?: string })?.caption
        if (status.type === StatusType.IMAGE) {
          result = await wa.status.sendImageStatus(media.file, { caption })
        } else {
          result = await wa.status.sendVideoStatus(media.file, { caption })
        }
      } else {
        throw new Error(
          `Invalid status type or missing media for status ID: ${status.id}`,
        )
      }

      if (
        result &&
        (result.id ||
          result.ack === 2 ||
          result.status === 'SUCCESS' ||
          (typeof result === 'object' && Object.keys(result).length > 0))
      ) {
        // Sukses jika ada ID atau ACK OK (WPP.chat.sendTextMessage)
        await db.userStatuses.update(status.id, {
          status: StatusState.POSTED,
          postedAt: new Date(),
        })
        console.log(
          `StatusScheduler: Status ID ${status.id} posted successfully.`,
        )
      } else {
        throw new Error(
          `Failed to post status ID ${status.id}: ${result?.error || result?.message || 'Unknown WPP error'}`,
        )
      }
    } catch (error: any) {
      console.error(
        `StatusScheduler: Failed to post status ID ${status.id}. Error:`,
        error,
      )
      await db.userStatuses.update(status.id, {
        status: StatusState.FAILED,
        // error: error.message, // Anda mungkin ingin menambahkan field 'error' ke UserStatus
      })
    } finally {
      isProcessing.current = false // Lepas lock
      console.log(
        `StatusScheduler: Released lock for status ID ${status.id}. Calling init for next...`,
      )
      await init() // Coba proses item berikutnya
    }
  }

  const cancelScheduledStatus = async (statusId: number) => {
    console.log(
      `StatusScheduler: Attempting to cancel scheduled status ID: ${statusId}`,
    )
    const updated = await db.userStatuses
      .where({ id: statusId, status: StatusState.SCHEDULER })
      .modify({
        status: StatusState.DRAFT,
        isScheduled: false,
        scheduledAt: null,
      })

    if (updated > 0) {
      console.log(
        `StatusScheduler: Status ID ${statusId} cancelled and moved to DRAFT.`,
      )
    } else {
      console.log(
        `StatusScheduler: Status ID ${statusId} not found or not in SCHEDULER state.`,
      )
    }
  }

  return {
    initializeScheduler,
    checkScheduled,
    cancelScheduledStatus,
    // init, // init mungkin tidak perlu diekspos jika checkScheduled sudah memanggilnya
  }
}

export default useStatusScheduler
