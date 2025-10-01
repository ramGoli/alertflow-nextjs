"use client"

import * as React from "react"
import {
  ColumnDef,
  ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
  VisibilityState,
} from "@tanstack/react-table"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertUpdate } from "../types/alert"
import { ArrowUpDown, ChevronDown, History, Save, User, Clock, MessageSquare, CheckCircle, MoreHorizontal, AlertTriangle, AlertCircle, Info, Zap } from "lucide-react"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { AlertHistoryVisualShadcn } from "./AlertHistoryVisualShadcn"
import { AdvancedFilter } from "./AdvancedFilter"
import { useAdvancedFilters } from "../hooks/useAdvancedFilters"

interface DataTableProps {
  data: Alert[]
  onUpdateAlert: (alertId: number, updates: AlertUpdate) => void
  loading: boolean
}

export function DataTable({ data, onUpdateAlert, loading }: DataTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [localNotes, setLocalNotes] = React.useState<{ [key: number]: string }>({})
  const [openDialogId, setOpenDialogId] = React.useState<number | null>(null)
  const [showHistory, setShowHistory] = React.useState(false)
  const [historyAlertId, setHistoryAlertId] = React.useState<number | null>(null)
  const textareaRefs = React.useRef<{ [key: number]: HTMLTextAreaElement | null }>({})

  // Use advanced filters
  const {
    columnConfigs,
    filters,
    filteredData,
    setFilters,
    clearAllFilters,
  } = useAdvancedFilters(data)

  // Debug logging
  React.useEffect(() => {
    // Data loaded
  }, [data])

  const getSeverityIcon = (severity: string) => {
    const severityConfig = {
      'CRITICAL': { 
        icon: AlertTriangle, 
        label: 'Critical'
      },
      'HIGH': { 
        icon: AlertCircle, 
        label: 'High'
      },
      'MEDIUM': { 
        icon: Info, 
        label: 'Medium'
      },
      'LOW': { 
        icon: CheckCircle, 
        label: 'Low'
      },
      'TRIGGERED': { 
        icon: Zap, 
        label: 'Triggered'
      }
    }
    return severityConfig[severity as keyof typeof severityConfig] || {
      icon: Info,
      label: severity
    }
  }

  const getStatusBadge = (status: string) => {
    const statusClasses = {
      'new': 'bg-blue-100 text-blue-800 border-blue-200',
      'in_progress': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'resolved': 'bg-green-100 text-green-800 border-green-200',
      'closed': 'bg-gray-100 text-gray-800 border-gray-200'
    }
    return statusClasses[status as keyof typeof statusClasses] || 'bg-gray-100 text-gray-800 border-gray-200'
  }

  const handleFieldEdit = (alertId: number, field: string, value: string) => {
    const fieldDisplayName = field === 'owner' ? 'Owner' : 
                            field === 'status' ? 'Status' : 
                            field === 'severity' ? 'Severity' : field
    onUpdateAlert(alertId, { 
      [field]: value,
      changed_by: 'ram.goli@databricks.com',
      change_reason: `${fieldDisplayName} updated via dropdown`
    })
  }

  // Create stable ref callback for each textarea
  const createTextareaRef = React.useCallback((alertId: number) => {
    return (el: HTMLTextAreaElement | null) => {
      textareaRefs.current[alertId] = el
    }
  }, [])

  const handleShowHistory = (alertId: number) => {
    setHistoryAlertId(alertId)
    setShowHistory(true)
  }

  const handleCloseHistory = () => {
    setShowHistory(false)
    setHistoryAlertId(null)
  }

  const handleNotesSave = (alertId: number) => {
    // Get the current value directly from the textarea
    const textarea = textareaRefs.current[alertId]
    const currentNotes = textarea?.value || ''
    
    onUpdateAlert(alertId, { 
      notes: currentNotes,
      changed_by: 'ram.goli@databricks.com',
      change_reason: 'Notes updated via save button'
    })
    setOpenDialogId(null) // Close dialog after saving
  }

  // Initialize local notes state when data changes
  React.useEffect(() => {
    const initialNotes: { [key: number]: string } = {}
    data.forEach(alert => {
      if (alert.notes !== undefined) {
        initialNotes[alert.id] = alert.notes
      }
    })
    setLocalNotes(initialNotes)
  }, [data])

  const columns: ColumnDef<Alert>[] = [
    {
      accessorKey: "id",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            ID
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      },
      cell: ({ row }) => {
        return <div className="font-mono">#{row.getValue("id")}</div>
      },
    },
    {
      accessorKey: "severity",
      header: "Severity",
      cell: ({ row }) => {
        const severity = row.getValue("severity") as string
        return (
          <Select
            value={severity}
            onValueChange={(value) => handleFieldEdit(row.original.id, 'severity', value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                <div className="flex items-center space-x-2">
                  {(() => {
                    const { icon: Icon } = getSeverityIcon(severity)
                    return <Icon className="h-4 w-4" />
                  })()}
                  <span>{severity}</span>
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LOW">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4" />
                  <span>Low</span>
                </div>
              </SelectItem>
              <SelectItem value="MEDIUM">
                <div className="flex items-center space-x-2">
                  <Info className="h-4 w-4" />
                  <span>Medium</span>
                </div>
              </SelectItem>
              <SelectItem value="HIGH">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>High</span>
                </div>
              </SelectItem>
              <SelectItem value="CRITICAL">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Critical</span>
                </div>
              </SelectItem>
              <SelectItem value="TRIGGERED">
                <div className="flex items-center space-x-2">
                  <Zap className="h-4 w-4" />
                  <span>Triggered</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        )
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        return (
          <Select
            value={status}
            onValueChange={(value) => handleFieldEdit(row.original.id, 'status', value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
            </SelectContent>
          </Select>
        )
      },
    },
        {
          accessorKey: "details",
          id: "details",
          header: ({ column }) => {
            return (
              <Button
                variant="ghost"
                onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
              >
                Alert Name
                <ArrowUpDown className="ml-2 h-4 w-4" />
              </Button>
            )
          },
          cell: ({ row }) => {
            // Use alert_name if available, otherwise fallback to title or alert_type
            let alertName = row.original.alert_name || 
                           row.original.title || 
                           row.original.alert_type || 
                           "N/A"
            
            // Remove "Databricks Alert: " prefix if it exists
            if (alertName && alertName.startsWith("Databricks Alert: ")) {
              alertName = alertName.replace("Databricks Alert: ", "")
            }
            
            return (
              <div className="max-w-md truncate font-mono text-sm" title={alertName}>
                {alertName}
              </div>
            )
          },
        },
    {
      id: "flow",
      header: "Flow",
      cell: ({ row }) => {
        return (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleShowHistory(row.original.id)}
          >
            <History className="h-4 w-4 mr-1" />
            Flow
          </Button>
        )
      },
    },
    {
      accessorKey: "owner",
      header: "Owner",
      cell: ({ row }) => {
        const owner = row.getValue("owner") as string
        return (
          <Select
            value={owner || 'Unassigned'}
            onValueChange={(value) => handleFieldEdit(row.original.id, 'owner', value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Unassigned">Unassigned</SelectItem>
              <SelectItem value="ram.goli@databricks.com">Ram Goli</SelectItem>
              <SelectItem value="sarah.johnson@databricks.com">Sarah Johnson</SelectItem>
              <SelectItem value="mike.chen@databricks.com">Mike Chen</SelectItem>
            </SelectContent>
          </Select>
        )
      },
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Created
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      },
      cell: ({ row }) => {
        const date = new Date(row.getValue("created_at"))
        return (
          <div className="text-sm text-gray-500">
            {date.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
              hour12: true
            })}
          </div>
        )
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const alert = row.original
        const isOpen = openDialogId === alert.id
        return (
          <Dialog open={isOpen} onOpenChange={(open) => setOpenDialogId(open ? alert.id : null)}>
            <DialogTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] focus:outline-none">
              <DialogHeader>
                <DialogTitle>Alert Notes - #{alert.id}</DialogTitle>
              </DialogHeader>
              <div className="grid w-full gap-2">
                <Textarea
                  key={`dialog-notes-${alert.id}`}
                  ref={createTextareaRef(alert.id)}
                  defaultValue={alert.notes || ''}
                  placeholder="Add notes for this alert..."
                  rows={4}
                  className="text-sm resize-none"
                />
                <div className="flex gap-2">
                  <Button onClick={() => handleNotesSave(alert.id)}>
                    <Save className="h-4 w-4 mr-2" />
                    Save Notes
                  </Button>
                  <Button variant="outline" onClick={() => setOpenDialogId(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )
      },
    },
  ]

  const table = useReactTable({
    data: filteredData,
    columns,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnVisibility,
    },
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="ml-2 text-gray-500">Loading alerts...</p>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between py-4">
        <AdvancedFilter
          columns={columnConfigs}
          filters={filters}
          onFiltersChange={setFilters}
          onClearAll={clearAllFilters}
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              Columns <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 bg-white border border-gray-200 shadow-lg z-50">
            <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => {
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize hover:bg-gray-100"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) =>
                      column.toggleVisibility(!!value)
                    }
                  >
                    {column.id}
                  </DropdownMenuCheckboxItem>
                )
              })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                const status = row.getValue("status") as string
                const isResolved = status === "resolved"
                const isClosed = status === "closed"
                const isInProgress = status === "in_progress"
                const isNew = status === "new"
                
                // Determine row styling based on status
                let rowClassName = ""
                let cellClassName = ""
                
                let rowStyle = {}
                
                if (isResolved) {
                  rowClassName = "bg-green-50 hover:bg-green-100 border-l-4 border-l-green-400"
                  cellClassName = "bg-green-50 border-green-200"
                } else if (isClosed) {
                  rowClassName = "hover:bg-gray-100 border-l-4 border-l-gray-400"
                  cellClassName = "border-gray-200"
                  rowStyle = { backgroundColor: '#F8FAFC' }
                } else if (isInProgress) {
                  rowClassName = "hover:bg-yellow-100 border-l-4 border-l-yellow-400"
                  cellClassName = "border-yellow-200"
                  rowStyle = { backgroundColor: '#FFFBEB' }
                } else if (isNew) {
                  rowClassName = "hover:bg-red-100 border-l-4 border-l-red-400"
                  cellClassName = "border-red-200"
                  rowStyle = { backgroundColor: '#FEF2F2' }
                }
                
                return (
                  <TableRow
                    key={row.id}
                    className={rowClassName}
                    style={rowStyle}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell 
                        key={cell.id} 
                        className={cellClassName}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between space-x-2 py-4">
        <div className="flex items-center space-x-6 lg:space-x-8">
          <div className="flex items-center space-x-2">
            <p className="text-sm font-medium">Rows per page</p>
            <Select
              value={`${table.getState().pagination.pageSize}`}
              onValueChange={(value) => {
                table.setPageSize(Number(value))
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={table.getState().pagination.pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 40, 50].map((pageSize) => (
                  <SelectItem key={pageSize} value={`${pageSize}`}>
                    {pageSize}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex w-[100px] items-center justify-center text-sm font-medium">
            Page {table.getState().pagination.pageIndex + 1} of{" "}
            {table.getPageCount()}
          </div>
        </div>
        
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious 
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  table.previousPage()
                }}
                className={!table.getCanPreviousPage() ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
            
            {/* Generate page numbers */}
            {Array.from({ length: table.getPageCount() }, (_, i) => i + 1).map((page) => {
              const currentPage = table.getState().pagination.pageIndex + 1
              const isCurrentPage = page === currentPage
              
              // Show first page, last page, current page, and pages around current
              const shouldShow = 
                page === 1 || 
                page === table.getPageCount() || 
                Math.abs(page - currentPage) <= 1

              if (!shouldShow) {
                // Show ellipsis for gaps
                if (page === 2 && currentPage > 4) {
                  return (
                    <PaginationItem key={`ellipsis-start`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  )
                }
                if (page === table.getPageCount() - 1 && currentPage < table.getPageCount() - 3) {
                  return (
                    <PaginationItem key={`ellipsis-end`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  )
                }
                return null
              }

              return (
                <PaginationItem key={page}>
                  <PaginationLink
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      table.setPageIndex(page - 1)
                    }}
                    isActive={isCurrentPage}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              )
            })}
            
            <PaginationItem>
              <PaginationNext 
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  table.nextPage()
                }}
                className={!table.getCanNextPage() ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
      
      {showHistory && historyAlertId && (
        <AlertHistoryVisualShadcn
          alertId={historyAlertId}
          isOpen={showHistory}
          onClose={handleCloseHistory}
        />
      )}
    </div>
  )
}
