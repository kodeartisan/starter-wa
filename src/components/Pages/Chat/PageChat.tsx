import ButtonExport from '@/components/Button/ButtonExport'
import InputAccountType from '@/components/Input/InputAccountType'
import InputMessageType from '@/components/Input/InputMessageType'
import InputSaveAs from '@/components/Input/InputSaveAs'
import LayoutPage from '@/components/Layout/LayoutPage'
import { AccountType, MessageType, SaveAs } from '@/constants'
import useFile from '@/hooks/useFile'
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import filterBy from '@/utils/filterBy'
import { showModalUpgrade } from '@/utils/util'
import { Stack } from '@mantine/core'
import { useForm } from '@mantine/form'
import type { ChatListOptions } from '@wppconnect/wa-js/dist/chat'
import _ from 'lodash'
import React from 'react'

const defaultValues = {
  accountType: AccountType.ALL,
  messageType: MessageType.ALL,
  saveAs: SaveAs.CSV,
}
const PageChat: React.FC = () => {
  const license = useLicense()
  const wa = useWa()
  const file = useFile()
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
    const { messageType, accountType, saveAs } = form.values
    const options: ChatListOptions = {
      onlyWithUnreadMessage: messageType === MessageType.HAVE_UNREAD_MESSAGES,
      onlyUsers: true,
    }
    const chats = (await wa.chat.list(options)) ?? []
    console.log('bla', chats)
    const filteredChats = _.chain(chats)
      .map((chat: any) => _.omit(chat, 'id'))
      .filter((chat: any) => filterBy.accountType(chat, accountType))
      .value()

    file.saveAs(saveAs, filteredChats)
  }
  return (
    <LayoutPage>
      <Stack justify="space-between" h={420}>
        <Stack>
          <InputMessageType form={form} />
          <InputAccountType form={form} />
          <InputSaveAs form={form} />
        </Stack>
        <ButtonExport onSubmit={handleSubmit} />
      </Stack>
    </LayoutPage>
  )
}

export default PageChat
