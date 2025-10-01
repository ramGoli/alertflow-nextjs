export type FilterType = 'text' | 'option' | 'date' | 'number'

export type FilterOperator = 
  | 'contains' | 'equals' | 'startsWith' | 'endsWith' // text
  | 'is' | 'isNot' | 'isAnyOf' | 'isNoneOf' // option
  | 'equals' | 'notEquals' | 'greaterThan' | 'lessThan' | 'between' // number/date

export interface FilterOption {
  label: string
  value: string
  count?: number
}

export interface Filter {
  id: string
  columnId: string
  type: FilterType
  operator: FilterOperator
  values: string[]
  label: string
}

export interface ColumnFilterConfig {
  id: string
  label: string
  type: FilterType
  options?: FilterOption[]
  placeholder?: string
}

export interface FilterState {
  filters: Filter[]
  activeFilters: string[]
}

