// src/components/Pages/Status/Modal/ModalCreateUpdateStatus.tsx
import InputSendLater from '@/components/Input/InputSendLater' // Impor
import Upload from '@/components/Input/Message/Upload'
import Modal from '@/components/Modal/Modal'
import { Media, Status as StatusState, StatusType } from '@/constants'
import useWa from '@/hooks/useWa'
import db, { type UserStatus } from '@/libs/db'
import { Icon } from '@iconify/react'
import {
  Button,
  ColorInput,
  Grid,
  Group,
  LoadingOverlay,
  Radio,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm, yupResolver } from '@mantine/form'
import { addMinutes, isFuture } from 'date-fns' // Added isFuture
import dayjs from 'dayjs' // Untuk mempermudah perbandingan tanggal
import React, { useEffect, useState } from 'react'
import * as yup from 'yup'

//Diasumsikan useStatusScheduler akan dibuat dan memiliki fungsi triggerProcessing
// import useStatusScheduler from '@/hooks/useStatusScheduler'; // Placeholder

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
  caption: yup.string().optional(),
  file: yup.mixed().when('type', {
    is: (typeVal) =>
      typeVal === StatusType.IMAGE || typeVal === StatusType.VIDEO,
    then: (s) =>
      s.test('file-required', 'File is required', function (value) {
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
  font: yup.number().optional().min(0).max(10),
  scheduler: yup.object().shape({
    enabled: yup.boolean(),
    scheduledAt: yup.date().nullable(),
  }),
})

const ModalCreateUpdateStatus: React.FC<Props> = ({
  opened,
  onClose,
  data = null,
}) => {
  const wa = useWa()
  // const statusScheduler = useStatusScheduler(); // Placeholder
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm({
    initialValues: {
      name: '',
      type: StatusType.TEXT,
      text: '',
      caption: '',
      file: null as File | null,
      backgroundColor: '#008069',
      font: 1,
      scheduler: {
        enabled: false,
        scheduledAt: addMinutes(new Date(), 5),
      },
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
          file: null,
          backgroundColor: data.backgroundColor || '#008069',
          font: data.font || 1,
          scheduler: {
            enabled: data.isScheduled || false,
            scheduledAt: data.scheduledAt || addMinutes(new Date(), 5),
          },
        })
      } else {
        form.reset()
        form.setFieldValue('scheduler', {
          enabled: false,
          scheduledAt: addMinutes(new Date(), 5),
        })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, opened])

  const handleSubmit = async (attemptToPost: boolean = false) => {
    if (form.validate().hasErrors) return
    setIsSubmitting(true)
    const {
      type,
      text,
      caption,
      file,
      name,
      backgroundColor,
      font,
      scheduler,
    } = form.values

    let targetDbStatus: string = StatusState.DRAFT
    let isActuallyScheduled = false
    let actualScheduledAt = null

    if (
      scheduler.enabled &&
      scheduler.scheduledAt &&
      isFuture(scheduler.scheduledAt)
    ) {
      isActuallyScheduled = true
      actualScheduledAt = scheduler.scheduledAt
      targetDbStatus = StatusState.SCHEDULER
    }

    // Jika "Post Now" atau waktu schedule sudah lewat dan attemptToPost=true
    if (attemptToPost) {
      if (
        !isActuallyScheduled ||
        (isActuallyScheduled && !isFuture(actualScheduledAt!))
      ) {
        targetDbStatus = StatusState.PENDING // Akan diproses segera
      }
      // Jika dijadwalkan untuk masa depan dan attemptToPost=true, tetap SCHEDULER
    }

    let statusPayload: Omit<
      UserStatus,
      'id' | 'createdAt' | 'status' | 'postedAt'
    > = {
      name:
        name ||
        (type === StatusType.TEXT
          ? text.substring(0, 30)
          : caption?.substring(0, 30) || 'Media Status'),
      type,
      message: '', // Akan diisi di bawah
      backgroundColor: type === StatusType.TEXT ? backgroundColor : undefined,
      font: type === StatusType.TEXT ? font : undefined,
      isScheduled: isActuallyScheduled,
      scheduledAt: actualScheduledAt,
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
          parentId: 0, // Akan diupdate nanti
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
        // Tidak ada file baru, gunakan media lama
        mediaFileId = (data.message as any).fileId
        statusPayload.message = {
          caption: caption || '',
          fileId: (data.message as any).fileId,
        }
      }

      let statusId: number
      if (data && data.id) {
        // Editing
        statusId = data.id
        const updateData: Partial<UserStatus> = {
          ...statusPayload,
          status: targetDbStatus,
          message:
            type === StatusType.TEXT
              ? statusPayload.message
              : { caption: caption || '', fileId: mediaFileId },
        }
        if (targetDbStatus === StatusState.POSTED)
          updateData.postedAt = new Date()

        await db.userStatuses.update(data.id, updateData)

        if (
          mediaFileId &&
          (type === StatusType.IMAGE || type === StatusType.VIDEO) &&
          file // Hanya jika file baru diupload
        ) {
          const oldFileId = (data.message as any)?.fileId
          if (oldFileId && oldFileId !== mediaFileId) {
            await db.media.delete(oldFileId) // Hapus media lama
          }
          await db.media.update(mediaFileId, { parentId: statusId })
        }
      } else {
        // Creating
        statusId = await db.userStatuses.add({
          ...(statusPayload as UserStatus), // Perlu cast karena createdAt & status & postedAt tidak ada di Omit
          createdAt: new Date(),
          status: targetDbStatus,
          postedAt: targetDbStatus === StatusState.POSTED ? new Date() : null,
          message:
            type === StatusType.TEXT
              ? statusPayload.message
              : { caption: caption || '', fileId: mediaFileId },
        })
        if (
          mediaFileId &&
          (type === StatusType.IMAGE || type === StatusType.VIDEO)
        ) {
          await db.media.update(mediaFileId, { parentId: statusId })
        }
      }

      if (attemptToPost && targetDbStatus === StatusState.PENDING) {
        // statusScheduler.triggerProcessing(); // Placeholder
        alert('Status will be posted shortly!')
      } else if (targetDbStatus === StatusState.SCHEDULER) {
        alert(data ? 'Status re-scheduled!' : 'Status scheduled!')
      } else {
        // DRAFT
        alert(data ? 'Status updated as draft!' : 'Status saved as draft!')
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

  const getSubmitButtonLabel = () => {
    const isScheduledForFuture =
      form.values.scheduler.enabled &&
      form.values.scheduler.scheduledAt &&
      isFuture(form.values.scheduler.scheduledAt)
    if (isScheduledForFuture) {
      return data && data.status === StatusState.POSTED
        ? 'Schedule Again'
        : 'Schedule Post'
    }
    return data && data.status === StatusState.POSTED
      ? 'Post Again'
      : 'Save & Post Now'
  }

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
                  data={fontOptions}
                  {...form.getInputProps('font')}
                  value={form.values.font?.toString()}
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
            <InputSendLater form={form} /> {/* Tambahkan ini */}
          </Stack>
        </Grid.Col>
      </Grid>
      <Group justify="flex-end" mt="xl">
        <Button
          onClick={() => handleSubmit(false)} // false: Save Draft/Schedule
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          {data
            ? form.values.scheduler.enabled &&
              isFuture(form.values.scheduler.scheduledAt!)
              ? 'Update Schedule'
              : 'Update Draft'
            : form.values.scheduler.enabled &&
                isFuture(form.values.scheduler.scheduledAt!)
              ? 'Save Schedule'
              : 'Save Draft'}
        </Button>
        <Button
          onClick={() => handleSubmit(true)} // true: Attempt to Post or Schedule
          loading={isSubmitting}
          disabled={isSubmitting}
          color="green"
        >
          {getSubmitButtonLabel()}
        </Button>
      </Group>
    </Modal>
  )
}

export default ModalCreateUpdateStatus
