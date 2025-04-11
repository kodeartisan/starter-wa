import { Action } from '@/constants'
import type { Response } from '@/types'
import { sendToBackgroundViaRelay } from '@plasmohq/messaging'
import type { Wid } from '@wppconnect/wa-js/dist/whatsapp'

export const find = async (chatId: string | Wid): Promise<Response<any>> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Chat.FIND,
    body: chatId,
  })
}

export const openChatBottom = async (
  chatId: string | Wid,
): Promise<Response<any>> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Chat.OPEN_CHAT_BOTTOM,
    body: chatId,
  })
}
