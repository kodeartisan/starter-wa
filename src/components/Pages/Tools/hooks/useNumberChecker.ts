// src/components/Pages/Tools/hooks/useNumberChecker.ts
import useLicense from '@/hooks/useLicense'
import useWa from '@/hooks/useWa'
import toast from '@/utils/toast'
import { delay, generateRandomDelay, showModalUpgrade } from '@/utils/util'
import FileSaver from 'file-saver'
import { useState } from 'react'
import * as XLSX from 'xlsx'

// Define the structure for a single validation result
export interface ValidationResult {
  number: string
  status: 'Valid' | 'Invalid' | 'Error' | 'Pending'
  error?: string
}

// Define the statistics structure
interface Stats {
  total: number
  valid: number
  invalid: number
  processed: number
}

/**
 * @hook useNumberChecker
 * @description Encapsulates all logic for the Number Checker feature,
 * including validation, state, anti-blocking, and exporting.
 */
export const useNumberChecker = () => {
  const wa = useWa()
  const license = useLicense()

  // State management
  const [isChecking, setIsChecking] = useState(false)
  const [results, setResults] = useState<ValidationResult[]>([])
  const [stats, setStats] = useState<Stats>({
    total: 0,
    valid: 0,
    invalid: 0,
    processed: 0,
  })
  const [delayMin, setDelayMin] = useState(2) // Default min delay in seconds
  const [delayMax, setDelayMax] = useState(5) // Default max delay in seconds
  const [abortController, setAbortController] =
    useState<AbortController | null>(null)

  /**
   * @description Resets the checker state and aborts any ongoing validation.
   */
  const resetChecker = () => {
    if (isChecking) {
      toast.info('Validation stopped by user.')
    }
    abortController?.abort()
    setIsChecking(false)
    setResults([])
    setStats({ total: 0, valid: 0, invalid: 0, processed: 0 })
    setAbortController(null)
  }

  /**
   * @description The core validation logic that iterates through numbers and checks their status.
   * @param {string[]} numbers - An array of numbers to validate.
   */
  const startValidation = async (numbers: string[]) => {
    if (isChecking) {
      toast.error('A validation process is already running.')
      return
    }

    // Handle Free Tier Limitation
    let numbersToProcess = numbers
    if (license.isFree() && numbers.length > 5) {
      toast.info('Free plan allows checking up to 5 numbers at a time.')
      showModalUpgrade()
      numbersToProcess = numbers.slice(0, 5)
    }

    const newAbortController = new AbortController()
    setAbortController(newAbortController)
    setIsChecking(true)

    // Initialize results with 'Pending' status
    const initialResults = numbersToProcess.map((number) => ({
      number,
      status: 'Pending' as const,
    }))
    setResults(initialResults)

    // Initialize stats
    const newStats: Stats = {
      total: numbersToProcess.length,
      valid: 0,
      invalid: 0,
      processed: 0,
    }
    setStats(newStats)

    for (let i = 0; i < numbersToProcess.length; i++) {
      if (newAbortController.signal.aborted) {
        break // Exit loop if user aborts
      }
      const number = numbersToProcess[i]
      let currentResult: ValidationResult

      try {
        const isExist = await wa.contact.isExist(`${number}@c.us`)
        currentResult = isExist
          ? { number, status: 'Valid' }
          : { number, status: 'Invalid' }
      } catch (e: any) {
        currentResult = { number, status: 'Error', error: e.message }
      }

      // Update stats and results state immutably
      setStats((prevStats) => {
        const updatedStats = {
          ...prevStats,
          processed: prevStats.processed + 1,
        }
        if (currentResult.status === 'Valid') updatedStats.valid++
        if (
          currentResult.status === 'Invalid' ||
          currentResult.status === 'Error'
        )
          updatedStats.invalid++
        return updatedStats
      })

      setResults((prevResults) =>
        prevResults.map((res) => (res.number === number ? currentResult : res)),
      )

      // Apply random delay, but not after the last number
      if (i < numbersToProcess.length - 1) {
        await delay(1000)
      }
    }

    setIsChecking(false)
    if (!abortController?.signal.aborted) {
      toast.success('Validation complete!')
    }
  }

  /**
   * @description Exports the validation results to a CSV or XLSX file.
   * @param {'csv' | 'xlsx'} format - The desired file format.
   * @param {'all' | 'valid' | 'invalid'} filter - The data subset to export.
   */
  const exportResults = (
    format: 'csv' | 'xlsx',
    filter: 'all' | 'valid' | 'invalid',
  ) => {
    if (results.length === 0) {
      toast.error('No results to export.')
      return
    }

    let dataToExport = results
    if (filter !== 'all') {
      const statusFilter = (filter.charAt(0).toUpperCase() +
        filter.slice(1)) as 'Valid' | 'Invalid'
      dataToExport = results.filter((r) => r.status === statusFilter)
    }

    if (dataToExport.length === 0) {
      toast.info(`No ${filter} numbers to export.`)
      return
    }

    const formattedData = dataToExport.map((r) => ({
      Number: r.number,
      Status: r.status,
    }))
    const filename = `number_checker_results_${filter}_${new Date().toISOString().slice(0, 10)}`

    if (format === 'xlsx') {
      const worksheet = XLSX.utils.json_to_sheet(formattedData)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Results')
      XLSX.writeFile(workbook, `${filename}.xlsx`)
    } else {
      // CSV
      const csvContent = [
        Object.keys(formattedData[0]).join(','),
        ...formattedData.map((row) => Object.values(row).join(',')),
      ].join('\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      FileSaver.saveAs(blob, `${filename}.csv`)
    }
    toast.success('Results exported successfully!')
  }

  return {
    isChecking,
    results,
    stats,
    delayMin,
    delayMax,
    setDelayMin,
    setDelayMax,
    startValidation,
    exportResults,
    resetChecker,
  }
}
