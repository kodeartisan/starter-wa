import { SaveAs } from '@/constants'
import { Group, Radio } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import React from 'react'

interface Props {
  form: UseFormReturnType<any>
}

const InputSaveAs: React.FC<Props> = ({ form }: Props) => {
  return (
    <>
      <Group mt={'sm'}>
        <Radio
          checked={form.values.saveAs === SaveAs.CSV}
          label="CSV"
          onChange={() => form.setFieldValue('saveAs', SaveAs.CSV)}
        />
        <Radio
          checked={form.values.saveAs === SaveAs.EXCEL}
          label="Excel"
          onChange={() => form.setFieldValue('saveAs', SaveAs.EXCEL)}
        />
        <Radio
          checked={form.values.saveAs === SaveAs.JSON}
          label="JSON"
          onChange={() => form.setFieldValue('saveAs', SaveAs.JSON)}
        />
        <Radio
          checked={form.values.saveAs === SaveAs.MARKDOWN}
          label="Markdown"
          onChange={() => form.setFieldValue('saveAs', SaveAs.MARKDOWN)}
        />
        <Radio
          checked={form.values.saveAs === SaveAs.HTML}
          label="HTML"
          onChange={() => form.setFieldValue('saveAs', SaveAs.HTML)}
        />
        <Radio
          checked={form.values.saveAs === SaveAs.VCARD}
          label="VCard"
          onChange={() => form.setFieldValue('saveAs', SaveAs.VCARD)}
        />
      </Group>
    </>
  )
}

export default InputSaveAs
