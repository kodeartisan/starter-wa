// src/components/Input/InputSaveAs.tsx
import { SaveAs } from '@/constants'
import useLicense from '@/hooks/useLicense' // ++ MODIFIED: Imported useLicense
import { Badge, Group, Radio } from '@mantine/core' // ++ MODIFIED: Imported Badge
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'
import { When } from 'react-if' // ++ MODIFIED: Imported When

interface Props {
  form: UseFormReturnType<any>
}

const InputSaveAs: React.FC<Props> = ({ form }: Props) => {
  const license = useLicense() // ++ ADDED: Initialize license hook

  // ++ ADDED: A helper component to avoid repetition for pro features.
  const ProRadio = ({ value, label }: { value: string; label: string }) => (
    <Radio
      checked={form.values.saveAs === value}
      label={
        <Group gap="xs">
          {label}
          <When condition={license.isFree()}>
            <Badge size="xs" variant="light" color="teal">
              PRO
            </Badge>
          </When>
        </Group>
      }
      onChange={() => form.setFieldValue('saveAs', value)}
    />
  )

  return (
    <>
      <Group mt={'sm'}>
        <Radio
          checked={form.values.saveAs === SaveAs.CSV}
          label="CSV"
          onChange={() => form.setFieldValue('saveAs', SaveAs.CSV)}
        />
        {/* ++ MODIFIED: Use the new ProRadio component for all pro formats. */}
        <ProRadio value={SaveAs.EXCEL} label="Excel" />
        <ProRadio value={SaveAs.JSON} label="JSON" />
        <ProRadio value={SaveAs.MARKDOWN} label="Markdown" />
        <ProRadio value={SaveAs.HTML} label="HTML" />
        <ProRadio value={SaveAs.VCARD} label="VCard" />
      </Group>
    </>
  )
}

export default InputSaveAs
