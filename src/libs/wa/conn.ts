import { Action } from '@/constants'
import { sendToBackgroundViaRelay } from '@plasmohq/messaging'
import type { Wid } from '@wppconnect/wa-js/dist/whatsapp'

export const getMyUserId = async (): Promise<Wid | undefined> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Conn.GET_MY_USER_ID,
  })
}

export const getProfile = async (): Promise<any> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Conn.GET_PROFILE,
  })
}
