import Modal from '@/components/Modal/Modal'
import useWa from '@/hooks/useWa'
import wa from '@/libs/wa'
import { useAppStore } from '@/stores/app'
import { Button, Center, Group, MultiSelect, Stack, Title } from '@mantine/core'
import { useForm } from '@mantine/form'
import React, { useEffect, useMemo, useState } from 'react'

interface Props {
  opened: boolean
  onClose: () => void
  onSubmit: (numbers: any[]) => void
}

const ModalSourceMyContact: React.FC<Props> = ({
  opened,
  onClose,
  onSubmit,
}: Props) => {
  const { isReady } = useWa()
  const [contacts, setContacts] = useState<[]>([])
  const formatedContacts = useMemo(() => {
    return contacts.map((contact: any) => ({
      label: contact.savedName,
      value: contact.phoneNumber,
    }))
  }, [contacts])
  const form = useForm({
    initialValues: {
      contacts: [],
    },
  })
  useEffect(() => {
    if (opened && isReady) {
      ;(async function () {
        const response = await wa.contact.list({ onlyMyContacts: true })
        setContacts(response)
      })()
    }
  }, [opened, isReady])

  const handleSubmit = () => {
    onClose()
    onSubmit(form.values.contacts)
    form.reset()
  }

  return (
    <Modal opened={opened} onClose={onClose} w={500} withCloseButton>
      <Stack justify="space-between">
        <Stack>
          <Center>
            <Title order={3}>My Contact</Title>
          </Center>
          <MultiSelect
            placeholder="Select contacts"
            searchable
            clearable
            data={formatedContacts}
            {...form.getInputProps('contacts')}
          />
        </Stack>
        <Group align="end" justify="end">
          <Button
            onClick={handleSubmit}
            disabled={!form.values.contacts.length}
          >
            Submit
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalSourceMyContact
