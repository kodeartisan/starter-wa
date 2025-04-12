import ButtonExport from '@/components/Button/ButtonExport'
import InputAccountType from '@/components/Input/Export/InputAccountType'
import InputContactType from '@/components/Input/Export/InputContactType'
import InputMessageType from '@/components/Input/Export/InputMessageType'
import InputSaveAs from '@/components/Input/Export/InputSaveAs'
import LayoutPage from '@/components/Layout/LayoutPage'
import { AccountType, ContactType, MessageType, SaveAs } from '@/constants'
import useFile from '@/hooks/useFile'
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import filterBy from '@/utils/filterBy'
import { showModalUpgrade } from '@/utils/util'
import { Stack } from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React from 'react'

const defaultValues = {
  accountType: AccountType.ALL,
  contactType: ContactType.ALL,
  messageType: MessageType.ALL,
  saveAs: SaveAs.CSV,
}
const TabContact: React.FC = () => {
  const wa = useWa()
  const file = useFile()
  const license = useLicense()
  const form = useForm({
    initialValues: defaultValues,
    validateInputOnChange: ['saveAs'],
    validate: {
      saveAs: (value) => {
        if (value !== SaveAs.CSV && license.isFree()) {
          form.setFieldValue('saveAs', SaveAs.CSV)
          showModalUpgrade()
        }
        return null
      },
    },
  })

  const handleSubmit = async () => {
    if (form.validate().hasErrors) {
      return
    }
    const { contactType, messageType, accountType, saveAs } = form.values
    const me = await wa.conn.getMyUserId()
    const contacts = (await wa.contact.list()) ?? []

    const filteredContacts = contacts
      .filter((contact) => filterBy.dontIncludeMe(contact, me.user))
      .filter((contact) => filterBy.contactType(contact, contactType))
      .filter((contact) => filterBy.messageType(contact, messageType))
      .filter((contact) => filterBy.accountType(contact, accountType))

    file.saveAs(saveAs, filteredContacts)
  }
  return (
    <>
      <Stack justify="space-between" h={420}>
        <Stack>
          <InputContactType form={form} />
          <InputMessageType form={form} />
          <InputAccountType form={form} />
          <InputSaveAs form={form} />
        </Stack>
        <ButtonExport onSubmit={handleSubmit} />
      </Stack>
    </>
  )
}

export default TabContact
