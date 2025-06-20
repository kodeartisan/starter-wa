// src/hooks/useDataQuery.ts
// START --- REMOVE UNUSED IMPORTS
import db, { type Contact } from '@/libs/db'
import type { EntityTable } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'

// END --- REMOVE UNUSED IMPORTS

type SortDirection = 'asc' | 'desc'
interface Sort {
  field: string
  direction: SortDirection
}
// MODIFIED: The SortState can now be a Sort object or null, representing the "unsorted" state.
type SortState = Sort | null

// ... (interface Filter can remain the same)
type FilterOperator =
  | 'equals'
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'greaterThan'
  | 'lessThan'
  | 'between'

interface Filter {
  field: string
  operator: FilterOperator
  value: any
  secondValue?: any
}

interface useDataQueryOptions<T> {
  //@ts-ignore
  table: EntityTable<T, 'id'>
  initialPageSize?: number
  searchField?: string
  initialSort?: Sort
  initialFilters?: Filter[]
}

export const useDataQuery = <T>(options: useDataQueryOptions<T>) => {
  const {
    table,
    initialPageSize = 10,
    searchField = 'name',
    initialSort = { field: 'id', direction: 'desc' },
    initialFilters = [],
  } = options

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [search, setSearch] = useState('')
  const [selectedRecords, setSelectedRecords] = useState<T[]>([])
  // MODIFIED: The sort state now uses the SortState type, allowing it to be null.
  const [sort, setSort] = useState<SortState>(initialSort)
  const [filters, setFilters] = useState<Filter[]>(initialFilters)

  // START --- The modal state for 'Add Label' is REMOVED from this hook.
  // END ---
  // ... (applyFilter function can remain the same)
  const applyFilter = (query: any, filter: Filter) => {
    const { field, operator, value, secondValue } = filter
    switch (operator) {
      case 'equals':
        return query.filter((item: any) => item[field] === value)
      case 'contains':
        return query.filter((item: any) =>
          String(item[field])
            .toLowerCase()
            .includes(String(value).toLowerCase()),
        )
      case 'startsWith':
        return query.filter((item: any) =>
          String(item[field])
            .toLowerCase()
            .startsWith(String(value).toLowerCase()),
        )
      case 'endsWith':
        return query.filter((item: any) =>
          String(item[field])
            .toLowerCase()
            .endsWith(String(value).toLowerCase()),
        )
      case 'greaterThan':
        return query.filter((item: any) => item[field] > value)
      case 'lessThan':
        return query.filter((item: any) => item[field] < value)
      case 'between':
        return query.filter(
          (item: any) =>
            item[field] >= value && item[field] <= (secondValue ?? value),
        )
      default:
        return query
    }
  }

  const data = useLiveQuery(
    async () => {
      if (pageSize <= 0) return { data: [], totalItems: 0, hasMore: false }

      const startIndex = (page - 1) * pageSize
      let query = search
        ? table.where(searchField).startsWithIgnoreCase(search)
        : table.toCollection()
      let results = await query.toArray()

      filters.forEach((filter) => {
        results = applyFilter(results, filter)
      })

      // MODIFIED: Sorting is now only applied if the `sort` state is not null.
      // If `sort` is null, the data remains in its default order from the database.
      if (sort) {
        results.sort((a: any, b: any) => {
          const aValue = a[sort.field]
          const bValue = b[sort.field]

          if (aValue === bValue) return 0
          const comparison = aValue > bValue ? 1 : -1
          return sort.direction === 'asc' ? comparison : -comparison
        })
      }

      const paginatedResults = results.slice(startIndex, startIndex + pageSize)

      return {
        data: paginatedResults,
        totalItems: results.length,
        hasMore: startIndex + paginatedResults.length < results.length,
      }
    },
    // MODIFIED: The dependency array now uses the entire `sort` object.
    [page, pageSize, search, sort, filters],
  )

  const _delete = async (id: any) => {
    if (confirm('Are you sure?')) {
      await table.delete(id)
    }
  }

  // START --- MODIFIED: The handleDeleteSelectedContacts now uses the generic 'table'
  /**
   * Handles the deletion of multiple selected contacts.
   */
  const handleDeleteSelectedContacts = async () => {
    const total = selectedRecords.length
    if (total === 0) return

    if (
      confirm(
        `Are you sure you want to delete ${total} selected contacts? This action cannot be undone.`,
      )
    ) {
      try {
        const ids = (selectedRecords as any[]).map((contact) => contact.id)

        // Using a transaction to ensure related data (like custom fields) is also deleted.
        await db.transaction(
          'rw',
          db.contacts,
          db.contactCustomFields,
          async () => {
            await db.contactCustomFields.where('contactId').anyOf(ids).delete()
            await db.contacts.bulkDelete(ids)
          },
        )
        setSelectedRecords([]) // Clear selection after deletion
      } catch (error) {
        console.error('Failed to bulk delete contacts:', error)
      }
    }
  }
  // END --- MODIFIED

  // START --- The handleAddLabelToContacts function is REMOVED from this hook.
  // END ---

  // ... (toggleSort and filter functions can remain the same)
  // MODIFIED: The toggleSort function now cycles through three states: 'asc', 'desc', and null (unsorted).
  const toggleSort = (field: string) => {
    setSort((currentSort) => {
      // Case 1: No current sort, or a new column is clicked. Start with 'asc'.
      if (!currentSort || currentSort.field !== field) {
        return { field, direction: 'asc' }
      }
      // Case 2: Currently sorted 'asc'. Switch to 'desc'.
      if (currentSort.direction === 'asc') {
        return { field, direction: 'desc' }
      }
      // Case 3: Currently sorted 'desc'. Switch to null to remove sorting.
      if (currentSort.direction === 'desc') {
        return null
      }
      // Fallback, should not be reached.
      return currentSort
    })
  }

  const addFilter = (filter: Filter) => {
    setFilters((prev) => [...prev, filter])
    setPage(1)
  }

  const removeFilter = (index: number) => {
    setFilters((prev) => prev.filter((_, i) => i !== index))
    setPage(1)
  }

  const updateFilter = (index: number, filter: Filter) => {
    setFilters((prev) => prev.map((f, i) => (i === index ? filter : f)))
    setPage(1)
  }

  const clearFilters = () => {
    setFilters([])
    setPage(1)
  }

  const derivedData = useMemo(
    () => ({
      data: data?.data ?? [],
      totalRecords: data?.totalItems ?? 0,
      hasMore: data?.hasMore ?? false,
    }),
    [data],
  )

  return {
    ...derivedData,
    selectedRecords,
    page,
    pageSize,
    search,
    sort, // This is now of type SortState (can be null)
    filters,
    setPage,
    setPageSize,
    setSelectedRecords,
    setSearch,
    toggleSort,
    addFilter,
    removeFilter,
    updateFilter,
    clearFilters,
    _delete,
    searchField,
    // START --- REMOVED MODAL STATE AND HANDLER FROM RETURN
    handleDeleteSelectedContacts,
    // END ---
  }
}

export default useDataQuery
