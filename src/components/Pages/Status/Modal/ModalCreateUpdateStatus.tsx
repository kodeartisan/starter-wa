// src/components/Pages/Status/Modal/ModalCreateUpdateStatus.tsx
import InputSendLater from '@/components/Input/InputSendLater'
import Upload from '@/components/Input/Message/Upload'
import Modal from '@/components/Modal/Modal'
import { Media, Status as StatusState, StatusType } from '@/constants'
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
} from '@mantine/core'
import { useForm } from '@mantine/form' // yupResolver removed
import { addMinutes, isFuture } from 'date-fns'
import _ from 'lodash' // Import lodash
import React, { useEffect, useState } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  data?: UserStatus | null
}

const ModalCreateUpdateStatus: React.FC<Props> = ({
  opened,
  onClose,
  data = null,
}) => {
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
      // ++ START: ADDED - Add 'repeat' to initial form values.
      repeat: 'NONE' as 'NONE' | 'DAILY' | 'WEEKLY',
      // ++ END: ADDED
      scheduler: {
        enabled: false,
        scheduledAt: addMinutes(new Date(), 5),
      },
    },
    validate: {
      type: (value) => (_.isEmpty(value) ? 'Status type is required' : null),
      text: (value, values) =>
        values.type === StatusType.TEXT && _.isEmpty(value)
          ? 'Text content is required'
          : null,
      file: (value, values) => {
        if (
          values.type === StatusType.IMAGE ||
          values.type === StatusType.VIDEO
        ) {
          return !value ? 'File is required' : null
        }
        return null
      },
    },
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
          file: null, // File is reset, user must re-upload if changing
          backgroundColor: data.backgroundColor || '#008069',
          font: data.font || 1,
          // ++ START: ADDED - Populate 'repeat' field from existing data or default to 'NONE'.
          repeat: data.repeat || 'NONE',
          // ++ END: ADDED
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
        // ++ START: ADDED - Ensure 'repeat' is reset for new entries.
        form.setFieldValue('repeat', 'NONE')
        // ++ END: ADDED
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
      repeat, // ++ ADDED - Destructure 'repeat' from form values.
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

    if (attemptToPost) {
      if (
        !isActuallyScheduled ||
        (isActuallyScheduled && !isFuture(actualScheduledAt!))
      ) {
        targetDbStatus = StatusState.PENDING
      }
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
      message: '',
      backgroundColor: type === StatusType.TEXT ? backgroundColor : undefined,
      font: type === StatusType.TEXT ? font : undefined,
      isScheduled: isActuallyScheduled,
      scheduledAt: actualScheduledAt,
      // ++ START: ADDED - Include 'repeat' in the payload. Only allow repeat if scheduling is enabled.
      repeat: scheduler.enabled ? repeat : 'NONE',
      // ++ END: ADDED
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
          parentId: 0, // Temporary, will be updated after status is saved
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
        // No new file uploaded, keep existing fileId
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
          file // A new file was actually uploaded
        ) {
          // New file uploaded, delete old one if it exists and is different
          const oldFileId = (data.message as any)?.fileId
          if (oldFileId && oldFileId !== mediaFileId) {
            await db.media.delete(oldFileId)
          }
          // Update parentId of the new media record
          await db.media.update(mediaFileId, { parentId: statusId })
        }
      } else {
        // Creating new status
        statusId = await db.userStatuses.add({
          ...(statusPayload as UserStatus), // Cast needed as it's not yet a full UserStatus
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
          // Update parentId of the new media record
          await db.media.update(mediaFileId, { parentId: statusId })
        }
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
              label="Status Name"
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
                  value={form.values.font?.toString()} // Ensure value is string for Select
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
            <InputSendLater form={form} />
            {/* ++ START: ADDED - Add the repeat schedule select input, visible only when scheduling is enabled. */}
            {form.values.scheduler.enabled && (
              <Select
                label="Repeat Schedule"
                description="Automatically re-post this status after it's sent."
                data={[
                  { value: 'NONE', label: 'Do not repeat' },
                  { value: 'DAILY', label: 'Repeat Daily' },
                  { value: 'WEEKLY', label: 'Repeat Weekly' },
                ]}
                {...form.getInputProps('repeat')}
              />
            )}
            {/* ++ END: ADDED */}
          </Stack>
        </Grid.Col>
      </Grid>
      <Group justify="flex-end" mt="xl">
        <Button
          onClick={() => handleSubmit(false)}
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
          onClick={() => handleSubmit(true)}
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
