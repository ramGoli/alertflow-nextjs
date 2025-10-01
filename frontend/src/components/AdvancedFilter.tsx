"use client"

import * as React from "react"
import { X, Plus, Filter, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Filter as FilterType, FilterOperator, ColumnFilterConfig } from "../types/filter"

interface AdvancedFilterProps {
  columns: ColumnFilterConfig[]
  filters: Filter[]
  onFiltersChange: (filters: Filter[]) => void
  onClearAll: () => void
}

const OPERATORS_BY_TYPE: Record<string, FilterOperator[]> = {
  text: ['contains', 'equals', 'startsWith', 'endsWith'],
  option: ['is', 'isNot', 'isAnyOf', 'isNoneOf'],
  number: ['equals', 'notEquals', 'greaterThan', 'lessThan', 'between'],
  date: ['equals', 'notEquals', 'greaterThan', 'lessThan', 'between'],
}

const OPERATOR_LABELS: Record<FilterOperator, string> = {
  contains: 'Contains',
  equals: 'Equals',
  startsWith: 'Starts with',
  endsWith: 'Ends with',
  is: 'Is',
  isNot: 'Is not',
  isAnyOf: 'Is any of',
  isNoneOf: 'Is none of',
  notEquals: 'Not equals',
  greaterThan: 'Greater than',
  lessThan: 'Less than',
  between: 'Between',
}

export function AdvancedFilter({ columns, filters, onFiltersChange, onClearAll }: AdvancedFilterProps) {
  const [isOpen, setIsOpen] = React.useState(false)

  const addFilter = (columnId: string) => {
    const column = columns.find(col => col.id === columnId)
    if (!column) return

    const newFilter: Filter = {
      id: `${columnId}-${Date.now()}`,
      columnId,
      type: column.type,
      operator: OPERATORS_BY_TYPE[column.type][0],
      values: [],
      label: column.label,
    }

    onFiltersChange([...filters, newFilter])
  }

  const updateFilter = (filterId: string, updates: Partial<Filter>) => {
    onFiltersChange(
      filters.map(filter =>
        filter.id === filterId ? { ...filter, ...updates } : filter
      )
    )
  }

  const removeFilter = (filterId: string) => {
    onFiltersChange(filters.filter(filter => filter.id !== filterId))
  }

  const getAvailableColumns = () => {
    const usedColumns = new Set(filters.map(f => f.columnId))
    return columns.filter(col => !usedColumns.has(col.id))
  }

  const renderFilterInput = (filter: Filter) => {
    const column = columns.find(col => col.id === filter.columnId)
    if (!column) return null

    switch (filter.type) {
      case 'text':
        return (
          <Input
            placeholder={column.placeholder || `Filter ${column.label.toLowerCase()}...`}
            value={filter.values[0] || ''}
            onChange={(e) => updateFilter(filter.id, { values: [e.target.value] })}
            className="w-48"
          />
        )

      case 'option':
        if (!column.options) return null
        
        if (filter.operator === 'isAnyOf' || filter.operator === 'isNoneOf') {
          return (
            <div className="w-48 max-h-32 overflow-y-auto border rounded-md p-2 space-y-1">
              {column.options.map(option => (
                <div key={option.value} className="flex items-center space-x-2">
                  <Checkbox
                    id={`${filter.id}-${option.value}`}
                    checked={filter.values.includes(option.value)}
                    onCheckedChange={(checked) => {
                      const newValues = checked
                        ? [...filter.values, option.value]
                        : filter.values.filter(v => v !== option.value)
                      updateFilter(filter.id, { values: newValues })
                    }}
                  />
                  <label
                    htmlFor={`${filter.id}-${option.value}`}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {option.label}
                    {option.count && (
                      <span className="ml-1 text-gray-500">({option.count})</span>
                    )}
                  </label>
                </div>
              ))}
            </div>
          )
        } else {
          return (
            <Select
              value={filter.values[0] || ''}
              onValueChange={(value) => updateFilter(filter.id, { values: [value] })}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder={`Select ${column.label.toLowerCase()}...`} />
              </SelectTrigger>
              <SelectContent>
                {column.options.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                    {option.count && (
                      <span className="ml-1 text-gray-500">({option.count})</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        }

      case 'number':
        return (
          <Input
            type="number"
            placeholder={column.placeholder || `Filter ${column.label.toLowerCase()}...`}
            value={filter.values[0] || ''}
            onChange={(e) => updateFilter(filter.id, { values: [e.target.value] })}
            className="w-32"
          />
        )

      case 'date':
        return (
          <Input
            type="date"
            value={filter.values[0] || ''}
            onChange={(e) => updateFilter(filter.id, { values: [e.target.value] })}
            className="w-32"
          />
        )

      default:
        return null
    }
  }

  return (
    <div className="flex items-center space-x-2">
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Filters
            {filters.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {filters.length}
              </Badge>
            )}
            <ChevronDown className="h-4 w-4 ml-2" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-80 bg-white border border-gray-200 shadow-lg z-50">
          <DropdownMenuLabel>Add Filter</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {getAvailableColumns().map(column => (
            <DropdownMenuItem
              key={column.id}
              onClick={() => addFilter(column.id)}
              className="cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-2" />
              {column.label}
            </DropdownMenuItem>
          ))}
          {getAvailableColumns().length === 0 && (
            <DropdownMenuItem disabled>
              All columns have filters applied
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {filters.length > 0 && (
        <Button variant="ghost" size="sm" onClick={onClearAll}>
          Clear all
        </Button>
      )}

      <div className="flex flex-wrap gap-2">
        {filters.map(filter => (
          <div
            key={filter.id}
            className="flex items-center space-x-2 bg-gray-100 rounded-md p-2"
          >
            <span className="text-sm font-medium">{filter.label}</span>
            
            <Select
              value={filter.operator}
              onValueChange={(value) => updateFilter(filter.id, { operator: value as FilterOperator })}
            >
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPERATORS_BY_TYPE[filter.type].map(operator => (
                  <SelectItem key={operator} value={operator}>
                    {OPERATOR_LABELS[operator]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {renderFilterInput(filter)}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeFilter(filter.id)}
              className="h-6 w-6 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
