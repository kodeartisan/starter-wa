import { Action } from '@/constants'
import type { Response } from '@/types'
import { sendToBackgroundViaRelay } from '@plasmohq/messaging'
import type { ChatListOptions } from '@wppconnect/wa-js/dist/chat'
import type { Wid } from '@wppconnect/wa-js/dist/whatsapp'

export const find = async (chatId: string | Wid): Promise<Response<any>> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Chat.FIND,
    body: chatId,
  })
}

export const openChatBottom = async (
  chatId: string,
): Promise<Response<any>> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Chat.OPEN_CHAT_BOTTOM,
    body: chatId,
  })
}

export const list = async (options: ChatListOptions = {}): Promise<any> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Chat.LIST,
    body: { options },
  })
}

export const setChatList = async (type: string, ids?: string | string[]) => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Chat.SET_CHAT_LIST,
    body: { type, ids },
  })
}

export const getActiveChat = async () => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Chat.GET_ACTIVE_CHAT,
    body: {},
  })
}
