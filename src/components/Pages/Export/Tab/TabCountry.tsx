import ButtonExport from '@/components/Button/ButtonExport'
import InputAccountType from '@/components/Input/Export/InputAccountType'
import InputCountry from '@/components/Input/Export/InputCountry'
import InputOnlyMyContact from '@/components/Input/Export/InputOnlyMyContact'
import InputSaveAs from '@/components/Input/Export/InputSaveAs'
import { AccountType, SaveAs } from '@/constants'
import useFile from '@/hooks/useFile'
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import filterBy from '@/utils/filterBy'
import { showModalUpgrade } from '@/utils/util'
import { Stack } from '@mantine/core'
import { isNotEmpty, useForm } from '@mantine/form'
import _ from 'lodash'
import React from 'react'

const defaultValues = {
  accountType: AccountType.ALL,
  country: null,
  onlyMyContact: false,
  saveAs: SaveAs.CSV,
}
const TabCountry: React.FC = () => {
  const license = useLicense()
  const wa = useWa()
  const file = useFile()
  const form = useForm({
    initialValues: defaultValues,
    validate: {
      country: isNotEmpty('Country required'),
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
    return
    const { country, accountType, saveAs, onlyMyContact } = form.values
    const me = await wa.conn.getMyUserId()
    const contacts = (await wa.contact.listContactByCountry(country)) ?? []

    const filteredContacts = contacts
      .filter((contact) => filterBy.dontIncludeMe(contact, me.user))
      .filter((contact) => filterBy.accountType(contact, accountType))
      .filter((contact) => filterBy.onlyMyContact(contact, onlyMyContact))

    file.saveAs(saveAs, filteredContacts)
  }
  return (
    <>
      <Stack justify="space-between" h={420}>
        <Stack>
          <InputCountry form={form} />
          <InputAccountType form={form} />
          <InputOnlyMyContact form={form} />
          <InputSaveAs form={form} />
        </Stack>
        <ButtonExport onSubmit={handleSubmit} />
      </Stack>
    </>
  )
}

export default TabCountry
