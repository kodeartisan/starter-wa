import { Action } from '@/constants' // Action constants

import { response } from '@/utils/response' // Utility for consistent response structure
import { relay } from '@plasmohq/messaging/relay'

const sendTextStatusRelay = () => {
  relay(
    {
      name: Action.Status.SEND_TEXT_STATUS,
    },
    async (req) => {
      console.log('kesini')
      try {
        const { text, options } = req.body
        await WPP.status.sendTextStatus(text, options)
        return response.success()
      } catch (error: any) {
        console.error('Error in SEND_TEXT_STATUS relay:', error)
        return response.error(error.message)
      }
    },
  )
}

const sendImageStatusRelay = () => {
  relay(
    {
      name: Action.Status.SEND_IMAGE_STATUS,
    },
    async (req) => {
      try {
        const { image, options } = req.body
        const result = await WPP.status.sendImageStatus(image, options)
        return response.success(result)
      } catch (error: any) {
        console.error('Error in SEND_IMAGE_STATUS relay:', error)
        return response.error(error.message)
      }
    },
  )
}

const sendVideoStatusRelay = () => {
  relay(
    {
      name: Action.Status.SEND_VIDEO_STATUS,
    },
    async (req) => {
      try {
        const { video, options } = req.body // Similar to image, assuming video is File or base64
        await WPP.status.sendVideoStatus(video, options)
        return response.success()
      } catch (error: any) {
        console.error('Error in SEND_VIDEO_STATUS relay:', error)
        return response.error(error.message)
      }
    },
  )
}

const initStatusRelay = () => {
  sendTextStatusRelay()
  sendImageStatusRelay()
  sendVideoStatusRelay()
}

export default initStatusRelay
