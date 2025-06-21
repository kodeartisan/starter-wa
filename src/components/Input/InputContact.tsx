// src/components/Input/InputContact.tsx
import useLicense from '@/hooks/useLicense'
import { Icon } from '@iconify/react'
import {
  ActionIcon,
  Button,
  Group,
  TagsInput,
  Text,
  Tooltip,
} from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import React from 'react'
import ExcelUploadPopover from './ExcelUploadPopover' // ++ MODIFIED: Import the new popover component.

interface Props {
  form: UseFormReturnType<any>
}

const InputContact: React.FC<Props> = ({ form }) => {
  const license = useLicense()
  const [showModalMyContact, modalMyContact] = useDisclosure(false)

  // This function adds an array of numbers to the form's 'numbers' field, ensuring uniqueness.
  const handleAddNumbers = (newNumbers: (string | number)[]) => {
    const currentValues = form.values.numbers
    const uniqueNumbers = [
      ...new Set([...currentValues, ...newNumbers.map(String)]),
    ]
    form.setFieldValue('numbers', uniqueNumbers)
  }

  // This function is passed to the ExcelUploadPopover to handle the data once confirmed.
  const handleConfirmExcelUpload = (parsedData: any[]) => {
    const newNumbers = parsedData
      .map((item) => item.number?.toString())
      .filter(Boolean)
    if (newNumbers.length > 0) {
      handleAddNumbers(newNumbers)
    }
  }

  return (
    <>
      <TagsInput
        label={
          <Group justify="space-between" w={687}>
            <Text fw={500}>
              Numbers{' '}
              {form.values.numbers.length
                ? `(${form.values.numbers.length})`
                : ''}
            </Text>
            <Group mb={6}>
              <Tooltip label="Input from my contact" position="top">
                <Button
                  size={'compact-sm'}
                  variant="outline"
                  onClick={() => modalMyContact.toggle()}
                >
                  <Icon icon={'tabler:address-book'} fontSize={26} />
                </Button>
              </Tooltip>
              {/* ++ MODIFIED: The complex Popover logic is now replaced by the self-contained ExcelUploadPopover component. */}
              <ExcelUploadPopover onConfirm={handleConfirmExcelUpload} />
            </Group>
          </Group>
        }
        placeholder="Number with country code, Press Enter to submit"
        {...form.getInputProps('numbers')}
        clearable
      />
    </>
  )
}

export default InputContact
