import { Action } from '@/constants'
import { sendToBackgroundViaRelay } from '@plasmohq/messaging'
import type { ContactListOptions } from '@wppconnect/wa-js/dist/contact'
import type { Wid } from '@wppconnect/wa-js/dist/whatsapp'

export const list = async (options: ContactListOptions = {}): Promise<[]> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Contact.LIST,
    body: options,
  })
}

export const isExist = async (contactId: string | Wid): Promise<boolean> => {
  return await sendToBackgroundViaRelay({
    //@ts-ignore
    name: Action.Contact.IS_EXIST,
    body: contactId,
  })
}
