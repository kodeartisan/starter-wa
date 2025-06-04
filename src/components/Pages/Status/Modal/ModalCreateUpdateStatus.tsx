// src/components/Pages/Status/Modal/ModalCreateUpdateStatus.tsx
import Upload from '@/components/Input/Message/Upload' // Reusing Upload component
import Modal from '@/components/Modal/Modal'
import { Media, Status as StatusState, StatusType } from '@/constants'
import useWa from '@/hooks/useWa'
import db, { type UserStatus } from '@/libs/db'
import { blobToBase64 } from '@/utils/convert'
import { Icon } from '@iconify/react' // Added Icon import
import {
  Button,
  Center,
  ColorInput,
  Grid,
  Group,
  LoadingOverlay,
  NumberInput,
  Radio, // Added Radio import
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm, yupResolver } from '@mantine/form'
import React, { useEffect, useMemo, useState } from 'react'
import * as yup from 'yup'

interface Props {
  opened: boolean
  onClose: () => void
  data?: UserStatus | null
}

const schema = yup.object().shape({
  name: yup.string().optional(),
  type: yup.string().required('Status type is required'),
  text: yup.string().when('type', {
    is: StatusType.TEXT,
    then: (s) => s.required('Text content is required'),
    otherwise: (s) => s.optional(),
  }),
  caption: yup.string().optional(), // File validation is handled by the Upload component and during submission
  file: yup.mixed().when('type', {
    is: (type) => type === StatusType.IMAGE || type === StatusType.VIDEO,
    then: (s) =>
      s.test('file-required', 'File is required', function (value) {
        // If editing and data.message.fileId exists, file is not required to change
        if (
          this.options.context?.editing &&
          this.options.context?.existingFileId
        ) {
          return true
        }
        return !!value
      }),
    otherwise: (s) => s.optional().nullable(),
  }),
  backgroundColor: yup.string().optional(),
  font: yup.number().optional().min(0).max(10), // Assuming WPP.Font_t values are within this range
})

const ModalCreateUpdateStatus: React.FC<Props> = ({
  opened,
  onClose,
  data = null,
}) => {
  const wa = useWa()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm({
    initialValues: {
      name: data?.name || '',
      type: data?.type || StatusType.TEXT,
      text:
        data && data.type === StatusType.TEXT ? (data.message as string) : '',
      caption:
        data &&
        (data.type === StatusType.IMAGE || data.type === StatusType.VIDEO)
          ? (data.message as { caption?: string })?.caption || ''
          : '',
      file: null as File | null,
      backgroundColor: data?.backgroundColor || '#008069', // Default WA green
      font: data?.font || 1,
    },
    validate: yupResolver(schema),
  })

  useEffect(() => {
    if (opened) {
      if (data) {
        form.setValues({
          name: data.name || '',
          type: data.type,
          text: data.type === StatusType.TEXT ? (data.message as string) : '',
          caption:
            data.type === StatusType.IMAGE || data.type === StatusType.VIDEO
              ? (data.message as { caption?: string })?.caption || ''
              : '',
          file: null, // File needs re-upload if changed or use existing
          backgroundColor: data.backgroundColor || '#008069',
          font: data.font || 1,
        })
      } else {
        form.reset()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened])

  const handleSubmit = async (postStatus: boolean = false) => {
    if (form.validate().hasErrors) return
    setIsSubmitting(true)
    const { type, text, caption, file, name, backgroundColor, font } =
      form.values

    let statusPayload: Omit<UserStatus, 'id' | 'createdAt' | 'status'> = {
      name:
        name ||
        (type === StatusType.TEXT
          ? text.substring(0, 30)
          : caption?.substring(0, 30) || 'Media Status'),
      type,
      message: '',
      backgroundColor: type === StatusType.TEXT ? backgroundColor : undefined,
      font: type === StatusType.TEXT ? font : undefined,
    }
    let mediaFileId: number | undefined = undefined

    try {
      if (type === StatusType.TEXT) {
        statusPayload.message = text
      } else if (
        (type === StatusType.IMAGE || type === StatusType.VIDEO) &&
        file
      ) {
        const mediaId = await db.media.add({
          parentId: 0, // Will be updated after statusId is known
          type: Media.STATUS_CONTENT,
          name: file.name,
          file: file,
          ext: file.type,
        })
        mediaFileId = mediaId
        statusPayload.message = { caption: caption || '', fileId: mediaId }
      } else if (
        data &&
        (data.type === StatusType.IMAGE || data.type === StatusType.VIDEO) &&
        (data.message as any)?.fileId
      ) {
        // No new file, but existing media
        mediaFileId = (data.message as any).fileId
        statusPayload.message = {
          caption: caption || '',
          fileId: (data.message as any).fileId,
        }
      }

      let statusId: number
      if (data && data.id) {
        // Editing existing status
        statusId = data.id
        await db.userStatuses.update(data.id, {
          ...statusPayload,
          message:
            type === StatusType.TEXT
              ? statusPayload.message
              : { caption: caption || '', fileId: mediaFileId },
        })
        // Update parentId if media was involved
        if (
          mediaFileId &&
          (type === StatusType.IMAGE || type === StatusType.VIDEO)
        ) {
          await db.media.update(mediaFileId, { parentId: statusId })
        }
      } else {
        // Creating new status
        statusId = await db.userStatuses.add({
          ...statusPayload,
          message:
            type === StatusType.TEXT
              ? statusPayload.message
              : { caption: caption || '', fileId: mediaFileId },
          createdAt: new Date(),
          status: StatusState.DRAFT, // Default to draft
        })
        // Update parentId if media was involved
        if (
          mediaFileId &&
          (type === StatusType.IMAGE || type === StatusType.VIDEO)
        ) {
          await db.media.update(mediaFileId, { parentId: statusId })
        }
      }

      if (postStatus) {
        let result
        if (type === StatusType.TEXT) {
          result = await wa.status.sendTextStatus(text, {
            backgroundColor,
            font,
          })
        } else if (type === StatusType.IMAGE && mediaFileId) {
          const mediaRecord = await db.media.get(mediaFileId)
          if (mediaRecord)
            result = await wa.status.sendImageStatus(mediaRecord.file, {
              caption,
            })
        } else if (type === StatusType.VIDEO && mediaFileId) {
          const mediaRecord = await db.media.get(mediaFileId)
          if (mediaRecord)
            result = await wa.status.sendVideoStatus(mediaRecord.file, {
              caption,
            })
        }

        if (result && result.status === 'SUCCESS') {
          await db.userStatuses.update(statusId, { status: StatusState.POSTED })
          alert('Status posted successfully!')
        } else {
          alert(`Failed to post status: ${result?.error || 'Unknown error'}`)
        }
      } else {
        alert(data ? 'Status updated!' : 'Status saved as draft!')
      }
      form.reset()
      onClose()
    } catch (error: any) {
      console.error('Failed to save/post status:', error)
      alert(`Error: ${error.message || 'Failed to process status.'}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const fontOptions = [
    { value: '0', label: 'Default (Sans Serif)' },
    { value: '1', label: 'Serif' },
    { value: '2', label: 'Fixed Width' },
    { value: '3', label: 'Script' },
    { value: '4', label: 'Funky' },
  ]

  return (
    <Modal
      opened={opened}
      onClose={() => {
        form.reset()
        onClose()
      }}
      w={800}
      withCloseButton
    >
      <LoadingOverlay visible={isSubmitting} />
      <Grid>
        <Grid.Col span={12}>
          {' '}
          {/* Adjusted span to take full width */}
          <Stack>
            <TextInput
              label="Status Name (Optional)"
              placeholder="e.g., Morning Update"
              {...form.getInputProps('name')}
            />
            <Radio.Group
              label={<Text fw={500}>Status Type</Text>}
              {...form.getInputProps('type')}
              withAsterisk
            >
              <Group mt="xs">
                <Radio
                  value={StatusType.TEXT}
                  label={
                    <Group gap="xs" wrap="nowrap">
                      <Icon icon="tabler:file-text" fontSize={20} />
                      <Text>Text</Text>
                    </Group>
                  }
                />
                <Radio
                  value={StatusType.IMAGE}
                  label={
                    <Group gap="xs" wrap="nowrap">
                      <Icon icon="tabler:photo" fontSize={20} />
                      <Text>Image</Text>
                    </Group>
                  }
                />
                <Radio
                  value={StatusType.VIDEO}
                  label={
                    <Group gap="xs" wrap="nowrap">
                      <Icon icon="tabler:video" fontSize={20} />
                      <Text>Video</Text>
                    </Group>
                  }
                />
              </Group>
            </Radio.Group>

            {form.values.type === StatusType.TEXT && (
              <>
                <Textarea
                  label="Text"
                  placeholder="What's on your mind?"
                  autosize
                  minRows={4}
                  {...form.getInputProps('text')}
                />
                <ColorInput
                  label="Background Color"
                  placeholder="Choose color"
                  format="hex"
                  {...form.getInputProps('backgroundColor')}
                />
                <Select
                  label="Font Style"
                  placeholder="Select font"
                  //@ts-ignore
                  data={fontOptions}
                  {...form.getInputProps('font')}
                  value={form.values.font?.toString()} // Select expects string value
                  onChange={(value) =>
                    form.setFieldValue('font', value ? parseInt(value) : 0)
                  }
                />
              </>
            )}
            {(form.values.type === StatusType.IMAGE ||
              form.values.type === StatusType.VIDEO) && (
              <>
                <Upload
                  type={
                    form.values.type === StatusType.IMAGE ? 'image' : 'video'
                  }
                  value={form.values.file}
                  onDrop={(droppedFile) =>
                    form.setFieldValue('file', droppedFile)
                  }
                />
                {form.errors.file && (
                  <Text c="red" size="sm">
                    {form.errors.file}
                  </Text>
                )}
                <Textarea
                  label="Caption (Optional)"
                  placeholder="Add a caption..."
                  autosize
                  minRows={2}
                  {...form.getInputProps('caption')}
                />
              </>
            )}
          </Stack>
        </Grid.Col>
      </Grid>
      <Group justify="flex-end" mt="xl">
        <Button
          onClick={() => handleSubmit(false)}
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          {data ? 'Update Draft' : 'Save Draft'}
        </Button>
        <Button
          onClick={() => handleSubmit(true)}
          loading={isSubmitting}
          disabled={isSubmitting}
          color="green"
        >
          {data && data.status === StatusState.POSTED
            ? 'Post Again'
            : 'Save & Post Status'}
        </Button>
      </Group>
    </Modal>
  )
}

export default ModalCreateUpdateStatus
