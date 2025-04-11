import { Account } from '@/constants'
import type { ChatModel, ContactModel } from '@wppconnect/wa-js/dist/whatsapp'

const button = (buttons: any[]) => {
  return buttons
    .map(({ type, label, value }) => {
      switch (type) {
        case 'text':
          return {
            text: value,
          }
        case 'url':
          return {
            text: label,
            url: value,
          }
        case 'phoneNumber':
          return {
            text: label,
            phoneNumber: value,
          }
        default:
          break
      }
    })
    .filter((button) => !!button)
}

const list = (rows: any[]) => {
  return rows.filter((row) => row.title !== '')
}

const contact = (contact: ContactModel) => {
  return {
    name: contact.name || contact.pushname || contact.shortName,
    number: contact.id.user,
    type: contact.isBusiness ? Account.BUSINESS : Account.PERSONAL,
  }
}

const chat = (chat: ChatModel) => {
  return {
    name: chat.contact.__x_pushname || chat.contact.__x_verifiedName,
    number: chat.id.user,
    //@ts-ignore
    type: chat.isBusiness ? Account.BUSINESS : Account.PERSONAL,
  }
}

export default {
  button,
  list,
  contact,
  chat,
}
