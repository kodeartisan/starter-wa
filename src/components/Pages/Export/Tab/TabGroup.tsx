import ButtonExport from '@/components/Button/ButtonExport'
import InputAccountType from '@/components/Input/Export/InputAccountType'
import InputContactType from '@/components/Input/Export/InputContactType'
import InputGroup from '@/components/Input/Export/InputGroup'
import InputIncludeAdmin from '@/components/Input/Export/InputIncludeAdmin'
import InputSaveAs from '@/components/Input/Export/InputSaveAs'
import { AccountType, ContactType, SaveAs } from '@/constants'
import useFile from '@/hooks/useFile'
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import { useAppStore } from '@/stores/app'
import filterBy from '@/utils/filterBy'
import { showModalUpgrade } from '@/utils/util'
import { Stack } from '@mantine/core'
import { useForm } from '@mantine/form'
import _ from 'lodash'
import React from 'react'

const defaultValues = {
  selectedGroups: [],
  accountType: AccountType.ALL,
  contactType: ContactType.ALL,
  includeAdmin: true,
  saveAs: SaveAs.CSV,
}

const TabGroup: React.FC = () => {
  const license = useLicense()
  const { groups } = useAppStore()
  const wa = useWa()
  const file = useFile()
  const form = useForm({
    initialValues: defaultValues,
    validateInputOnChange: ['saveAs'],
    validate: {
      selectedGroups: (value) => {
        if (_.isEmpty(value)) {
          return 'Required'
        }
        return null
      },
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
    const { selectedGroups, accountType, includeAdmin, saveAs } = form.values
    const me = await wa.conn.getMyUserId()
    console.log('groups', groups)
    const filteredParticipants = _.chain(groups)
      .filter((group: any) => selectedGroups.includes(group.id))
      .flatMap((group: any) => {
        return group.participants.map((participant: any) => ({
          ...participant,
          group: group.name,
        }))
      })
      .filter((participant: any) =>
        filterBy.dontIncludeMe(participant, me.user),
      )
      .filter((participant: any) =>
        filterBy.accountType(participant, accountType),
      )
      .filter((participant: any) =>
        filterBy.includeAdmin(participant, includeAdmin),
      )
      .value()

    file.saveAs(saveAs, filteredParticipants)
  }
  return (
    <>
      <Stack justify="space-between" h={420} p={'md'}>
        <Stack>
          <InputGroup form={form} />
          <InputAccountType form={form} />
          <InputContactType form={form} />
          <InputIncludeAdmin form={form} />
          <InputSaveAs form={form} />
        </Stack>
        <ButtonExport onSubmit={handleSubmit} />
      </Stack>
    </>
  )
}

export default TabGroup
