import { Account } from '@/constants'
import type {
  ChatModel,
  ContactModel,
  ParticipantModel,
} from '@wppconnect/wa-js/dist/whatsapp'
import _ from 'lodash'
import country from './country'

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
  const countryCode = WPP.whatsapp.functions.getCountryShortcodeByPhone(
    contact.id.user,
  )
  const hasUnread = WPP.chat.get(contact.id._serialized)?.hasUnread ?? false
  const selectedCountry = country.getCountryByCode(countryCode)
  return {
    country: selectedCountry.label,
    phoneNumber: contact.id.user,
    publicName: (contact.pushname || contact.verifiedName) ?? '-',
    savedName: contact.name ?? '-',
    isBlocked: contact.isContactBlocked,
    isBusiness: contact.isBusiness,
    isMyContact: WPP.whatsapp.functions.getIsMyContact(contact),
    hasUnread: hasUnread,
    isGroup: contact.isGroup,
  }
}

const chat = (chat: ChatModel) => {
  const countryCode = WPP.whatsapp.functions.getCountryShortcodeByPhone(
    chat.id.user,
  )
  const selectedCountry = country.getCountryByCode(countryCode)
  const contact = WPP.whatsapp.ContactStore.get(chat.id._serialized)
  let newChat: any = {
    id: chat.id,
    country: selectedCountry.label,
    phoneNumber: contact.id.user,
    publicName: (contact.pushname || contact.verifiedName) ?? '-',
    savedName: contact.name ?? '-',
    isBlocked: contact.isContactBlocked,
    isBusiness: contact.isBusiness,
    isMyContact: WPP.whatsapp.functions.getIsMyContact(contact),
    hasUnread: chat.hasUnread,
  }

  return newChat
}

const participant = (participant: ParticipantModel) => {
  const hasUnread = WPP.chat.get(participant.id._serialized)?.hasUnread ?? false
  const contact = WPP.whatsapp.ContactStore.get(participant.id._serialized)
  return {
    number: contact.id.user,
    publicName: (contact.pushname || contact.verifiedName) ?? '-',
    savedName: contact.name ?? '-',
    isBlocked: contact.isContactBlocked,
    isAdmin: participant.isAdmin,
    isBusiness: contact.isBusiness,
    isMyContact: WPP.whatsapp.functions.getIsMyContact(contact),
  }
}

export default {
  button,
  list,
  contact,
  chat,
  participant,
}
