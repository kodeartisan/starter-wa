import { SaveAs, Setting } from '@/constants'
import { storage } from '@/libs/storage'
import FileSaver from 'file-saver'
import _ from 'lodash'
import * as XLSX from 'xlsx'
import useLicense from './useLicense'

const useFile = () => {
  const license = useLicense()

  const getSelectedColumns = async () => {
    const savedColumns = await storage.get<Record<string, boolean>>(
      Setting.EXPORT_COLUMNS,
    )
    return (
      savedColumns || {
        country: true,
        phoneNumber: true,
        publicName: true,
        savedName: true,
        isBlocked: true,
        isBusiness: true,
        isMyContact: true,
        hasUnread: true,
      }
    )
  }

  const maskFields = (obj: any) => _.mapValues(obj, () => '********')

  const serializeData = async (data: any) => {
    const selectedColumns = await getSelectedColumns()
    const filteredData = data.map((item: any) =>
      _.pickBy(item, (_, key) => selectedColumns[key] === true),
    )
    if (license.isFree()) {
      return _.chain(filteredData)
        .map((item, index) => (index > 10 ? maskFields(item) : item))
        .value()
    }
    return filteredData
  }

  const generateFilename = () => {
    const currentDate = new Date()
    return currentDate.toISOString().slice(0, 10)
  }

  const generateVCard = (contact: any) => {
    const name = contact.savedName || contact.publicName || 'Unknown Contact'
    const phone = contact.phoneNumber ? `+${contact.phoneNumber}` : ''
    return `
BEGIN:VCARD
VERSION:3.0
FN:${name}
TEL;TYPE=CELL:${phone}
END:VCARD
`.trim()
  }

  const saveAsVCard = (data: any[]) => {
    const vcardStrings = data.map((contact) => generateVCard(contact))
    const vcardContent = vcardStrings.join('\n')
    const blob = new Blob([vcardContent], { type: 'text/vcard' })
    FileSaver.saveAs(blob, `${generateFilename()}.vcf`)
  }

  const saveAs = async (fileType: string, data: any) => {
    const newData = await serializeData(data)
    switch (fileType) {
      case SaveAs.CSV:
        saveAsCSV(newData)
        break
      case SaveAs.EXCEL:
        saveAsExcel(newData)
        break
      case SaveAs.JSON:
        saveAsJson(newData)
        break
      case SaveAs.MARKDOWN:
        saveAsMarkdown(newData)
        break
      case SaveAs.HTML:
        saveAsHTML(newData)
        break
      case SaveAs.VCARD:
        saveAsVCard(newData)
        break
      default:
        break
    }
  }

  const saveAsJson = (data: any) => {
    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    FileSaver.saveAs(blob, `${generateFilename()}.json`)
  }

  const saveAsCSV = (data: any) => {
    if (!data || data.length === 0) return
    const headers = Object.keys(data[0])
    const csvRows = data.map((obj: any, index: number) => {
      const row = [index + 1].concat(
        headers.map((header) => {
          const value = obj[header]
          return typeof value === 'boolean' ? (value ? '✅' : '❌') : value
        }),
      )
      return row.join(',')
    })
    let csvString = ['#'].concat(headers.map(_.snakeCase)).join(',') + '\n'
    csvString += csvRows.join('\n')
    const blob = new Blob([csvString], { type: 'text/csv' })
    FileSaver.saveAs(blob, `${generateFilename()}.csv`)
  }

  const saveAsExcel = (data: any) => {
    if (!data || data.length === 0) return
    const headers = Object.keys(data[0])
    const xlsxRows = data.map((obj, index) => {
      const row = [` ${index + 1}`].concat(
        headers.map((header) => {
          const value = obj[header]
          return typeof value === 'boolean' ? (value ? '✅' : '❌') : value
        }),
      )
      return row
    })
    const xlsxData = [['#', ...headers.map(_.snakeCase)]].concat(xlsxRows)
    const workbook = XLSX.utils.book_new()
    const worksheet = XLSX.utils.aoa_to_sheet(xlsxData)
    worksheet['!cols'] = [{ wch: 3 }].concat(headers.map(() => ({ wch: 15 })))
    if (!worksheet['!rows']) worksheet['!rows'] = []
    const fixedRowHeight = 20
    for (let i = 1; i <= data.length; i++) {
      worksheet['!rows'][i] = { hpt: fixedRowHeight }
    }
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet 1')
    XLSX.writeFile(workbook, `${generateFilename()}.xlsx`)
  }

  const saveAsMarkdown = (data: any) => {
    if (!data || data.length === 0) return
    const headers = Object.keys(data[0])
    const markdownRows = data.map((obj: any, index: number) => {
      const row = [index + 1].concat(
        headers.map((header) => {
          const value = obj[header]
          return typeof value === 'boolean' ? (value ? '✅' : '❌') : value
        }),
      )
      return `| ${row.join(' | ')} |`
    })
    let markdownString =
      ['| #', ...headers.map(_.snakeCase)].join(' | ') + ' |\n'
    markdownString += '| --- |' + headers.map(() => ' --- |').join('') + '\n'
    markdownString += markdownRows.join('\n')
    const blob = new Blob([markdownString], { type: 'text/markdown' })
    FileSaver.saveAs(blob, `${generateFilename()}.md`)
  }

  const saveAsHTML = (data: any) => {
    if (!data || data.length === 0) return
    const headers = Object.keys(data[0])
    const htmlRows = data.map((obj: any, index: number) => {
      const row = [index + 1].concat(
        headers.map((header) => {
          const value = obj[header]
          return typeof value === 'boolean' ? (value ? '✅' : '❌') : value
        }),
      )
      return `<tr style="border: 1px solid black;"><td style="border: 1px solid black;">${row.join(
        '</td><td style="border: 1px solid black;">',
      )}</td></tr>`
    })
    let htmlString =
      '<table style="border-collapse: collapse; border: 1px solid black;">'
    htmlString += `<tr style="border: 1px solid black;"><th style="border: 1px solid black;">#</th>${headers
      .map(_.snakeCase)
      .map((header) => `<th style="border: 1px solid black;">${header}</th>`)
      .join('')}</tr>`
    htmlString += htmlRows.join('')
    htmlString += '</table>'
    const blob = new Blob([htmlString], { type: 'text/html' })
    FileSaver.saveAs(blob, `${generateFilename()}.html`)
  }

  return { saveAs }
}

export default useFile
