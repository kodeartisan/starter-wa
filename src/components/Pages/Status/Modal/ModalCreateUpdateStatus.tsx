// src/components/Pages/Status/Modal/ModalCreateUpdateStatus.tsx
import InputSendLater from '@/components/Input/InputSendLater'
import Upload from '@/components/Input/Message/Upload'
import Modal from '@/components/Modal/Modal'
import { Media, Status as StatusState, StatusType } from '@/constants'
import useLicense from '@/hooks/useLicense' // Import license hook
import db, { type UserStatus } from '@/libs/db'
import toast from '@/utils/toast'
import { showModalUpgrade } from '@/utils/util' // Import upgrade modal utility
import { Icon } from '@iconify/react'
import {
  Button,
  ColorInput,
  Grid,
  Group,
  LoadingOverlay,
  MultiSelect,
  NumberInput,
  Radio,
  ScrollArea,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core'
import { useForm } from '@mantine/form'
import { addMinutes, isFuture } from 'date-fns'
import _ from 'lodash'
import React, { useEffect, useState } from 'react'
import { When } from 'react-if'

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
  const license = useLicense() // Initialize license hook

  const form = useForm({
    initialValues: {
      name: '',
      type: StatusType.TEXT,
      text: '',
      caption: '',
      file: null as File | null,
      backgroundColor: '#008069',
      font: 1,
      repeat: {
        type: 'NONE' as 'NONE' | 'DAILY' | 'WEEKLY' | 'CUSTOM',
        config: {
          days: [] as number[],
          dayOfMonth: null as number | null,
        },
      },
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
          !data &&
          (values.type === StatusType.IMAGE || values.type === StatusType.VIDEO)
        ) {
          return !value ? 'File is required' : null
        }
        return null
      },
      repeat: {
        config: {
          days: (value, values) => {
            if (
              values.repeat.type === 'CUSTOM' &&
              _.isEmpty(value) &&
              !values.repeat.config.dayOfMonth
            ) {
              return 'For custom repeat, please select days or a date.'
            }
            return null
          },
        },
      },
      // ++ START: MODIFIED - Added validation for the scheduler to restrict it to Pro users.
      scheduler: (value) => {
        // Check if the user is on the free plan and tries to enable the scheduler.
        if (license.isFree() && value.enabled) {
          // Immediately disable the feature in the form state.
          form.setFieldValue('scheduler.enabled', false)
          // Show the upgrade modal.
          showModalUpgrade()
          // Return a validation error message.
          return 'Scheduler is a Pro feature.'
        }
        // These are the existing validation rules for when the feature is used by a Pro user.
        if (value.enabled && !value.scheduledAt) {
          return 'Scheduled date and time is required.'
        }
        if (
          value.enabled &&
          value.scheduledAt &&
          !isFuture(new Date(value.scheduledAt))
        ) {
          return 'Scheduled time must be in the future.'
        }
        return null
      },
      // ++ END: MODIFIED
    },
    validateInputOnChange: ['scheduler.enabled'],
  })

  // This function handles changes to the status type (Text, Image, Video).
  // It checks the user's license before allowing a change to a Pro feature.
  const handleTypeChange = (value: string) => {
    // Check if the user is on the free plan and is attempting to select a pro feature.
    if (
      license.isFree() &&
      (value === StatusType.IMAGE || value === StatusType.VIDEO)
    ) {
      // If so, show the upgrade modal.
      showModalUpgrade()
      // And crucially, do not update the form's state. This prevents the selection.
      return
    }
    // If the check passes, update the form field to the new type.
    form.setFieldValue('type', value)
  }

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
          //@ts-ignore
          repeat: data.repeat || {
            type: 'NONE',
            config: { days: [], dayOfMonth: null },
          },
          scheduler: {
            enabled: !!data.isScheduled,
            scheduledAt: data.scheduledAt || addMinutes(new Date(), 5),
          },
        })
      } else {
        form.reset()
        form.setFieldValue('scheduler', {
          enabled: false,
          scheduledAt: addMinutes(new Date(), 5),
        })
        form.setFieldValue('repeat', {
          type: 'NONE',
          config: { days: [], dayOfMonth: null },
        })
      }
    }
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
      repeat,
    } = form.values

    let targetDbStatus: string = StatusState.DRAFT
    let isActuallyScheduled = scheduler.enabled
    let actualScheduledAt = null

    if (
      scheduler.enabled &&
      scheduler.scheduledAt &&
      isFuture(scheduler.scheduledAt)
    ) {
      actualScheduledAt = scheduler.scheduledAt
      targetDbStatus = StatusState.SCHEDULER
    } else {
      isActuallyScheduled = false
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
      isScheduled: isActuallyScheduled ? 1 : 0,
      scheduledAt: actualScheduledAt,
      repeat: scheduler.enabled ? repeat : { type: 'NONE' },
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
          parentId: 0,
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
        mediaFileId = (data.message as any).fileId
        statusPayload.message = {
          caption: caption || '',
          fileId: (data.message as any).fileId,
        }
      }

      let statusId: number
      if (data && data.id) {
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
          file
        ) {
          const oldFileId = (data.message as any)?.fileId
          if (oldFileId && oldFileId !== mediaFileId) {
            await db.media.delete(oldFileId)
          }
          await db.media.update(mediaFileId, { parentId: statusId })
        }
      } else {
        statusId = await db.userStatuses.add({
          ...(statusPayload as UserStatus),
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

      form.reset()
      onClose()
    } catch (error: any) {
      console.error('Failed to save/post status:', error)
      toast.error(`Error: ${error.message || 'Failed to process status.'}`)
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
      <ScrollArea h={650}>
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
                value={form.values.type}
                onChange={handleTypeChange}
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

              <InputSendLater form={form} />

              <When condition={form.values.scheduler.enabled}>
                <Select
                  label="Repeat Schedule"
                  description="Automatically re-post this status after it's sent."
                  data={[
                    { value: 'NONE', label: 'Do not repeat' },
                    { value: 'DAILY', label: 'Repeat Daily' },
                    { value: 'WEEKLY', label: 'Repeat Weekly' },
                    { value: 'CUSTOM', label: 'Custom Repeat...' },
                  ]}
                  {...form.getInputProps('repeat.type')}
                />
                <When condition={form.values.repeat.type === 'CUSTOM'}>
                  <Stack
                    gap="sm"
                    p="md"
                    style={{
                      border: '1px solid var(--mantine-color-gray-3)',
                      borderRadius: 'var(--mantine-radius-md)',
                    }}
                  >
                    <MultiSelect
                      label="Repeat on specific days of the week"
                      placeholder="e.g., Monday, Friday"
                      data={[
                        { value: '1', label: 'Monday' },
                        { value: '2', label: 'Tuesday' },
                        { value: '3', label: 'Wednesday' },
                        { value: '4', label: 'Thursday' },
                        { value: '5', label: 'Friday' },
                        { value: '6', label: 'Saturday' },
                        { value: '0', label: 'Sunday' },
                      ]}
                      {...form.getInputProps('repeat.config.days')}
                      onChange={(values) =>
                        form.setFieldValue(
                          'repeat.config.days',
                          values.map(Number),
                        )
                      }
                      clearable
                    />
                    <Text size="sm" ta="center" c="dimmed">
                      OR
                    </Text>
                    <NumberInput
                      label="Repeat on a specific day of the month"
                      placeholder="e.g., 15"
                      min={1}
                      max={31}
                      {...form.getInputProps('repeat.config.dayOfMonth')}
                      error={form.errors['repeat.config.days']}
                    />
                  </Stack>
                </When>
              </When>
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
      </ScrollArea>
    </Modal>
  )
}

export default ModalCreateUpdateStatus
