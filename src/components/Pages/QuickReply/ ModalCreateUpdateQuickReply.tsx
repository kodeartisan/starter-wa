import InputMessage from '@/components/Input/Message/InputMessage'
import useInputMessage from '@/components/Input/Message/useInputMessage'
import Modal from '@/components/Modal/Modal'
import { Media, Message } from '@/constants'
import db, { type QuickReply } from '@/libs/db' // Import QuickReply type
import { formHasErrors, isTypeMessageMedia, resetForms } from '@/utils/util' // resetForms mungkin tidak diperlukan di sini lagi jika ditangani oleh useEffect
import { Button, Center, Group, Stack, TextInput, Title } from '@mantine/core'
import { useForm, yupResolver } from '@mantine/form'
import React, { useEffect } from 'react' // Import useEffect
import * as yup from 'yup'

interface Props {
  opened: boolean
  onClose: () => void
  data?: QuickReply | null // Properti data untuk quick reply yang diedit
}

const schema = yup.object().shape({
  name: yup.string().min(1, 'Required'),
})

const ModalCreateUpdateQuickReply: React.FC<Props> = ({
  opened,
  onClose,
  data = null, // Default ke null jika tidak ada data
}: Props) => {
  const {
    form: inputMessageForm,
    getMessage,
    insertBroadcastFile,
  } = useInputMessage()

  const form = useForm({
    initialValues: {
      name: '',
    },
    validate: yupResolver(schema),
  })

  useEffect(() => {
    if (opened) {
      if (data) {
        // Mode Edit: Modal terbuka dan ada data
        form.setValues({ name: data.name })

        const messageData = data.message as any
        const type = data.type

        // Reset inputMessageForm ke nilai defaultnya terlebih dahulu
        // Ini penting untuk membersihkan field dari tipe pesan sebelumnya jika tipe berubah
        inputMessageForm.reset()

        // Kemudian, isi dengan nilai dari 'data'
        inputMessageForm.setFieldValue('type', type)

        switch (type) {
          case Message.TEXT:
            inputMessageForm.setFieldValue('inputText', messageData as string)
            break
          case Message.IMAGE:
            inputMessageForm.setFieldValue(
              'inputImage.caption',
              messageData?.caption || '',
            )
            // File (inputImage.file) tidak di-prefill di sini. Pengguna harus memilih ulang.
            // Jika file lama ingin dipertahankan tanpa re-upload, logika handleSubmit perlu disesuaikan.
            inputMessageForm.setFieldValue('inputImage.file', null) // Pastikan null agar validasi/logika upload baru berjalan
            break
          case Message.VIDEO:
            inputMessageForm.setFieldValue(
              'inputVideo.caption',
              messageData?.caption || '',
            )
            inputMessageForm.setFieldValue('inputVideo.file', null)
            break
          case Message.FILE:
            inputMessageForm.setFieldValue(
              'inputFile.caption',
              messageData?.caption || '',
            )
            // Jika messageData adalah string untuk FILE (caption), maka:
            // inputMessageForm.setFieldValue('inputFile.caption', messageData as string);
            inputMessageForm.setFieldValue('inputFile.file', null)
            break
          case Message.LOCATION:
            inputMessageForm.setFieldValue('inputLocation', messageData)
            break
          case Message.POLL:
            inputMessageForm.setFieldValue('inputPoll', messageData)
            break
          default:
            // Fallback untuk tipe yang mungkin belum ditangani secara eksplisit
            if (typeof messageData === 'string' && !isTypeMessageMedia(type)) {
              inputMessageForm.setFieldValue('inputText', messageData)
            }
            break
        }
      } else {
        // Mode Create: Modal terbuka, tapi tidak ada data
        form.reset()
        inputMessageForm.reset()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened]) // Hanya jalankan efek ini ketika 'data' atau 'opened' berubah.
  // 'form' dan 'inputMessageForm' (dan metode-metodenya seperti setValues, reset)
  // adalah referensi stabil dari hook useForm, jadi tidak perlu dimasukkan ke dependency array
  // untuk tujuan inisialisasi form ini.

  const handleSubmit = async () => {
    if (formHasErrors(form, inputMessageForm)) return

    const { type } = inputMessageForm.values
    const { name } = form.values
    const messagePayload = getMessage()

    if (data && data.id !== undefined) {
      // Mode Edit
      await db.quickReplies.update(data.id, {
        name,
        type,
        message: messagePayload,
      })

      const newFileIsSelected =
        (type === Message.IMAGE && inputMessageForm.values.inputImage.file) ||
        (type === Message.VIDEO && inputMessageForm.values.inputVideo.file) ||
        (type === Message.FILE && inputMessageForm.values.inputFile.file)

      if (isTypeMessageMedia(type)) {
        if (newFileIsSelected) {
          // Jika file baru dipilih, hapus media lama dan tambahkan yang baru
          await db.media
            .where({ parentId: data.id, type: Media.QUICK_REPLY })
            .delete()
          await insertBroadcastFile(data.id, Media.QUICK_REPLY)
        }
        // Jika tidak ada file baru yang dipilih, media lama (jika ada dan tipe tidak berubah drastis) akan tetap.
        // Namun, jika tipe berubah dari non-media menjadi media, file baru HARUS ada.
        // Validasi form di useInputMessage akan menangani ini.
      } else if (isTypeMessageMedia(data.type) && !isTypeMessageMedia(type)) {
        // Jika tipe berubah dari media ke non-media, hapus media lama.
        await db.media
          .where({ parentId: data.id, type: Media.QUICK_REPLY })
          .delete()
      }
    } else {
      // Mode Create
      const quickReplyId = await db.quickReplies.add({
        name,
        type,
        message: messagePayload,
      })
      if (isTypeMessageMedia(type)) {
        // Pastikan quickReplyId adalah number sebelum meneruskannya
        if (typeof quickReplyId === 'number') {
          await insertBroadcastFile(quickReplyId, Media.QUICK_REPLY)
        } else {
          console.error('Failed to get quickReplyId as number')
        }
      }
    }
    onClose()
  }

  const handleClose = () => {
    onClose()
  }

  return (
    <Modal opened={opened} onClose={handleClose} w={750} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>{data ? 'Edit' : 'Create'} Quick Reply</Title>
          </Center>
          <TextInput label="Name" required {...form.getInputProps('name')} />
          <InputMessage disabledTemplateButton form={inputMessageForm} />
        </Stack>
        <Group align="end" justify="end">
          <Button onClick={handleSubmit}>Submit</Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalCreateUpdateQuickReply
