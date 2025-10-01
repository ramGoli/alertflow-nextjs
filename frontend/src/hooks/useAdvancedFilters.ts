import { useState, useMemo, useCallback } from 'react'
import { Alert } from '../types/alert'
import { Filter, ColumnFilterConfig, FilterState } from '../types/filter'

export function useAdvancedFilters(data: Alert[]) {
  const [filters, setFilters] = useState<Filter[]>([])

  const columnConfigs: ColumnFilterConfig[] = useMemo(() => [
        {
          id: 'alert_name',
          label: 'Alert Name',
          type: 'text',
          placeholder: 'Filter alert names...',
        },
    {
      id: 'severity',
      label: 'Severity',
      type: 'option',
      options: [
        { label: 'Critical', value: 'CRITICAL' },
        { label: 'High', value: 'HIGH' },
        { label: 'Medium', value: 'MEDIUM' },
        { label: 'Low', value: 'LOW' },
        { label: 'Triggered', value: 'TRIGGERED' },
      ],
    },
    {
      id: 'status',
      label: 'Status',
      type: 'option',
      options: [
        { label: 'New', value: 'new' },
        { label: 'In Progress', value: 'in_progress' },
        { label: 'Resolved', value: 'resolved' },
        { label: 'Closed', value: 'closed' },
      ],
    },
    {
      id: 'owner',
      label: 'Owner',
      type: 'option',
      options: [
        { label: 'Unassigned', value: 'Unassigned' },
        { label: 'Ram Goli', value: 'ram.goli@databricks.com' },
        { label: 'Sarah Johnson', value: 'sarah.johnson@databricks.com' },
        { label: 'Mike Chen', value: 'mike.chen@databricks.com' },
      ],
    },
  ], [])

  const applyFilters = useCallback((data: Alert[], filters: Filter[]): Alert[] => {
    if (filters.length === 0) return data

    return data.filter(row => {
      return filters.every(filter => {
        const value = getColumnValue(row, filter.columnId)
        return matchesFilter(value, filter)
      })
    })
  }, [])

  const getColumnValue = (row: Alert, columnId: string): any => {
    switch (columnId) {
      case 'alert_name':
        let alertName = row.alert_name || row.title || row.alert_type || ''
        // Remove "Databricks Alert: " prefix if it exists
        if (alertName && alertName.startsWith("Databricks Alert: ")) {
          alertName = alertName.replace("Databricks Alert: ", "")
        }
        return alertName
      case 'severity':
        return row.severity
      case 'status':
        return row.status
      case 'owner':
        return row.owner || 'Unassigned'
      default:
        return ''
    }
  }

  const matchesFilter = (value: any, filter: Filter): boolean => {
    if (!filter.values.length) return true

    switch (filter.operator) {
      case 'contains':
        return value?.toString().toLowerCase().includes(filter.values[0]?.toLowerCase() || '')
      case 'equals':
        return value?.toString() === filter.values[0]
      case 'startsWith':
        return value?.toString().toLowerCase().startsWith(filter.values[0]?.toLowerCase() || '')
      case 'endsWith':
        return value?.toString().toLowerCase().endsWith(filter.values[0]?.toLowerCase() || '')
      case 'is':
        return value?.toString() === filter.values[0]
      case 'isNot':
        return value?.toString() !== filter.values[0]
      case 'isAnyOf':
        return filter.values.includes(value?.toString() || '')
      case 'isNoneOf':
        return !filter.values.includes(value?.toString() || '')
      case 'greaterThan':
        return new Date(value) > new Date(filter.values[0])
      case 'lessThan':
        return new Date(value) < new Date(filter.values[0])
      case 'between':
        if (filter.values.length < 2) return true
        const date = new Date(value)
        return date >= new Date(filter.values[0]) && date <= new Date(filter.values[1])
      default:
        return true
    }
  }

  const filteredData = useMemo(() => {
    return applyFilters(data, filters)
  }, [data, filters, applyFilters])

  const clearAllFilters = useCallback(() => {
    setFilters([])
  }, [])

  const filterState: FilterState = {
    filters,
    activeFilters: filters.map(f => f.columnId),
  }

  return {
    columnConfigs,
    filters,
    filteredData,
    filterState,
    setFilters,
    clearAllFilters,
  }
}
