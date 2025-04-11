import type { ContactModel } from '@wppconnect/wa-js/dist/whatsapp'

const dontIncludeLid = (contact: ContactModel) => contact.id.server !== 'lid'

const dontIncludeMe = (contact: any, number: any) =>
  contact.phoneNumber !== number

export default {
  dontIncludeLid,
  dontIncludeMe,
}
