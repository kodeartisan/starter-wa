import ModalSourceMyContact from '@/components/Modal/ModalSourceMyContact'
import ModalSourceSegmentation from '@/components/Modal/ModalSourceSegmentation'
import useLicense from '@/hooks/useLicense'
import { showModalUpgrade } from '@/utils/util'
import { Icon } from '@iconify/react'
import { Button, Group, TagsInput, Text, Tooltip } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import { useDisclosure } from '@mantine/hooks'
import React from 'react'
import { When } from 'react-if'

interface Props {
  form: UseFormReturnType<any>
  showSegmentation?: boolean
}

const InputContact: React.FC<Props> = ({
  form,
  showSegmentation = true,
}: Props) => {
  const license = useLicense()
  const [showModalSegmentation, modalSegmentation] = useDisclosure(false)
  const [showModalMyContact, modalMyContact] = useDisclosure(false)

  const handleAddNumbers = (newNumbers: number[]) => {
    const currentValues = form.values.numbers
    form.setFieldValue('numbers', [
      ...new Set([...currentValues, ...newNumbers]),
    ])
  }

  return (
    <>
      <TagsInput
        label={
          <Group justify="space-between" w={687}>
            <Text fw={500}>
              Numbers
              {form.values.numbers.length
                ? `(${form.values.numbers.length})`
                : ''}
            </Text>
            <Group mb={6}>
              <Tooltip label="Input from my contact" position="top">
                <Button
                  size={'compact-sm'}
                  variant="outline"
                  onClick={() => {
                    if (license.isFree()) {
                      showModalUpgrade()
                      return
                    }
                    modalMyContact.toggle()
                  }}
                >
                  <Icon icon={'tabler:address-book'} fontSize={26} />
                </Button>
              </Tooltip>
              <When condition={showSegmentation}>
                <Tooltip label="Input from segmentation" position="top">
                  <Button
                    size={'compact-sm'}
                    variant="outline"
                    onClick={() => modalSegmentation.toggle()}
                  >
                    <Icon icon={'tabler:filter'} fontSize={24} />
                  </Button>
                </Tooltip>
              </When>

              {/* <Tooltip label="Input from excel" position="top">
                  <Button size={'compact-sm'} variant="outline">
                    <Icon icon={'tabler:file-excel'} fontSize={26} />
                  </Button>
                </Tooltip> */}
            </Group>
          </Group>
        }
        placeholder="Number with country code, Press Enter to submit"
        {...form.getInputProps('numbers')}
        clearable
      />
      <ModalSourceSegmentation
        opened={showModalSegmentation}
        onClose={modalSegmentation.close}
        onSubmit={handleAddNumbers}
      />
      <ModalSourceMyContact
        opened={showModalMyContact}
        onClose={modalMyContact.close}
        onSubmit={handleAddNumbers}
      />
    </>
  )
}

export default InputContact
