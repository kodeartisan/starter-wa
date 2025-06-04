// src/libs/wa/status.ts
import { Action } from '@/constants' // Updated Action constants
import type { Response } from '@/types'
import { sendToBackgroundViaRelay } from '@plasmohq/messaging'
import type {
  ImageStatusOptions,
  TextStatusOptions,
  VideoStatusOptions,
} from '@wppconnect/wa-js/dist/status'

export const sendTextStatus = async (
  text: string,
  options?: TextStatusOptions,
): Promise<Response<any>> => {
  return await sendToBackgroundViaRelay({
    // @ts-ignore
    name: Action.Status.SEND_TEXT_STATUS,
    body: { text, options },
  })
}

export const sendImageStatus = async (
  image: File | string, // File object or base64 string
  options?: ImageStatusOptions,
): Promise<Response<any>> => {
  // If 'image' is a File object, it will be serialized by the relay mechanism.
  // The receiving end in status.relay.ts should expect this.
  // WPP.status.sendImageStatus can handle a File object directly.
  return await sendToBackgroundViaRelay({
    // @ts-ignore
    name: Action.Status.SEND_IMAGE_STATUS,
    body: { image, options },
  })
}

export const sendVideoStatus = async (
  video: File | string, // File object or base64 string
  options?: VideoStatusOptions,
): Promise<Response<any>> => {
  return await sendToBackgroundViaRelay({
    // @ts-ignore
    name: Action.Status.SEND_VIDEO_STATUS,
    body: { video, options },
  })
}

export default {
  sendTextStatus,
  sendImageStatus,
  sendVideoStatus,
}
