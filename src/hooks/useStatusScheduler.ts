// src/hooks/useStatusScheduler.ts
import { Status as StatusState, StatusType } from '@/constants'
import db, { type Media as MediaRecord, type UserStatus } from '@/libs/db'
import wa from '@/libs/wa'
import { delay, generateRandomDelay } from '@/utils/util'
import dayjs from 'dayjs'
import _ from 'lodash'
import { useRef } from 'react'

const useStatusScheduler = () => {
  const isProcessing = useRef(false)

  const initializeScheduler = async () => {
    await db.userStatuses
      .where('status')
      .equals(StatusState.RUNNING)
      .modify({ status: StatusState.PENDING })
    await checkScheduled()
  }

  const checkScheduled = async () => {
    if (isProcessing.current) {
      return
    }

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

    await init()
  }

  const init = async () => {
    if (isProcessing.current) {
      return
    }
    isProcessing.current = true
    try {
      const statusToPost = await db.userStatuses
        .where('status')
        .equals(StatusState.PENDING)
        .first()
      if (!statusToPost) {
        isProcessing.current = false
        return
      }
      await postStatus(statusToPost)
    } catch (error) {
      console.error('StatusScheduler: Error during init or posting:', error)
    } finally {
    }
  }

  const postStatus = async (status: UserStatus) => {
    try {
      await db.userStatuses.update(status.id, { status: StatusState.RUNNING })

      await delay(generateRandomDelay(1000, 3000))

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
            `Media file not found for status ID: ${status.id}, fileId: ${
              (status.message as any).fileId
            }`,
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
        await db.userStatuses.update(status.id, {
          status: StatusState.POSTED,
          postedAt: new Date(),
        })

        // ++ START: ADDED - Logic to handle repeating statuses.
        // After a status is successfully posted, check if it needs to be repeated.
        if (status.repeat && status.repeat !== 'NONE') {
          // Create a deep clone of the original status, but remove the database ID
          // so a new record will be created.
          const newStatusData = _.cloneDeep(status)
          delete newStatusData.id

          let nextScheduleDate: Date | null = null

          // Calculate the next schedule date based on the repeat setting.
          if (status.repeat === 'DAILY') {
            nextScheduleDate = dayjs().add(1, 'day').toDate()
          } else if (status.repeat === 'WEEKLY') {
            nextScheduleDate = dayjs().add(7, 'days').toDate()
          }

          if (nextScheduleDate) {
            // Prepare the new status object for insertion into the database.
            const repeatedStatus: UserStatus = {
              ...newStatusData,
              isScheduled: true,
              scheduledAt: nextScheduleDate,
              status: StatusState.SCHEDULER, // Set the new status to 'SCHEDULER'.
              postedAt: null, // Reset the postedAt timestamp.
              createdAt: new Date(), // Set a new creation date.
            }

            // Add the new, rescheduled status to the database.
            await db.userStatuses.add(repeatedStatus)
            console.log(
              `StatusScheduler: Repeated status ID ${status.id}. New scheduled post created for ${nextScheduleDate}.`,
            )
          }
        }
        // ++ END: ADDED
      } else {
        throw new Error(
          `Failed to post status ID ${status.id}: ${
            result?.error || result?.message || 'Unknown WPP error'
          }`,
        )
      }
    } catch (error: any) {
      console.error(
        `StatusScheduler: Failed to post status ID ${status.id}. Error:`,
        error,
      )
      await db.userStatuses.update(status.id, {
        status: StatusState.FAILED,
      })
    } finally {
      isProcessing.current = false
      await init()
    }
  }

  const cancelScheduledStatus = async (statusId: number) => {
    const updated = await db.userStatuses
      .where({ id: statusId, status: StatusState.SCHEDULER })
      .modify({
        status: StatusState.DRAFT,
        isScheduled: false,
        scheduledAt: null,
      })

    if (updated > 0) {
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
  }
}

export default useStatusScheduler
