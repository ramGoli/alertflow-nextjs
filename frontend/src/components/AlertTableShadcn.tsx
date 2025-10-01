import React, { useState, useEffect } from 'react'
import { Alert, AlertUpdate } from '../types/alert'
import { AlertHistoryVisualShadcn } from './AlertHistoryVisualShadcn'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { History, Save, User, AlertTriangle, Clock, MessageSquare, Filter, Eye, EyeOff, ChevronDown, Settings2, AlertCircle, Info, CheckCircle, Zap } from 'lucide-react'

interface AlertTableShadcnProps {
  alerts: Alert[]
  onUpdateAlert: (alertId: number, updates: AlertUpdate) => void
  loading: boolean
}

export function AlertTableShadcn({ alerts, onUpdateAlert, loading }: AlertTableShadcnProps) {
  const [editingAlert, setEditingAlert] = useState<number | null>(null)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [localNotes, setLocalNotes] = useState<{ [key: number]: string }>({})
  const [historyAlertId, setHistoryAlertId] = useState<number | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    severity: true,
    status: true,
    message: true,
    owner: true,
    created_at: true,
    notes: true,
    actions: true
  })
  
  // Filter state
  const [filters, setFilters] = useState({
    severity: '',
    status: '',
    owner: ''
  })
  
  // Column definitions
  const columns = [
    { key: 'id', label: 'ID', width: 'w-20' },
    { key: 'severity', label: 'Severity', width: 'w-24' },
    { key: 'status', label: 'Status', width: 'w-28' },
    { key: 'message', label: 'Message', width: 'w-96' },
    { key: 'owner', label: 'Owner', width: 'w-40' },
    { key: 'created_at', label: 'Created', width: 'w-32' },
    { key: 'notes', label: 'Notes', width: 'w-64' },
    { key: 'actions', label: 'Actions', width: 'w-24' }
  ]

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

  const getOwnerBadge = (owner: string) => {
    if (!owner || owner === 'Unassigned') {
      return 'bg-gray-100 text-gray-600 border-gray-200'
    }
    return 'bg-blue-100 text-blue-800 border-blue-200'
  }

  const handleFieldEdit = (alertId: number, field: string, value: string) => {
    const fieldDisplayName = field === 'owner' ? 'Owner' : field === 'status' ? 'Status' : field
    onUpdateAlert(alertId, { 
      [field]: value,
      changed_by: 'ram.goli@databricks.com',
      change_reason: `${fieldDisplayName} updated via dropdown`
    })
    setEditingAlert(null)
    setEditingField(null)
  }

  const handleNotesChange = (alertId: number, newNotes: string) => {
    setLocalNotes(prev => ({
      ...prev,
      [alertId]: newNotes
    }))
  }

  const handleNotesSave = (alertId: number) => {
    onUpdateAlert(alertId, { 
      notes: localNotes[alertId] || '',
      changed_by: 'ram.goli@databricks.com',
      change_reason: 'Notes updated via save button'
    })
  }

  const handleShowHistory = (alertId: number) => {
    setHistoryAlertId(alertId)
    setShowHistory(true)
  }

  const handleCloseHistory = () => {
    setShowHistory(false)
    setHistoryAlertId(null)
  }

  // Filter alerts based on current filters
  const filteredAlerts = alerts.filter(alert => {
    if (filters.severity && alert.severity !== filters.severity) return false
    if (filters.status && alert.status !== filters.status) return false
    if (filters.owner && alert.owner !== filters.owner) return false
    return true
  })

  // Toggle column visibility
  const toggleColumn = (columnKey: string) => {
    setVisibleColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey as keyof typeof prev]
    }))
  }

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      severity: '',
      status: '',
      owner: ''
    })
  }

  // Get unique values for filter dropdowns
  const getUniqueValues = (field: keyof Alert) => {
    const values = alerts.map(alert => alert[field]).filter(Boolean)
    return Array.from(new Set(values)).sort()
  }

  // Initialize local notes state when alerts change
  useEffect(() => {
    const initialNotes: { [key: number]: string } = {}
    alerts.forEach(alert => {
      if (alert.notes !== undefined) {
        initialNotes[alert.id] = alert.notes
      }
    })
    setLocalNotes(initialNotes)
  }, [alerts])


  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <p className="ml-2 text-gray-500">Loading alerts...</p>
      </div>
    )
  }

  if (alerts.length === 0) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-4 text-lg font-semibold">No alerts found</h3>
        <p className="text-gray-500">Alerts will appear here when they are created.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters and Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex flex-wrap gap-4">
          {/* Severity Filter */}
          <Select
            value={filters.severity}
            onValueChange={(value) => setFilters(prev => ({ ...prev, severity: value }))}
          >
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Severities</SelectItem>
              {getUniqueValues('severity').map(severity => (
                <SelectItem key={severity} value={severity}>{severity}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={filters.status}
            onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}
          >
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Statuses</SelectItem>
              {getUniqueValues('status').map(status => (
                <SelectItem key={status} value={status}>{status}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Owner Filter */}
          <Select
            value={filters.owner}
            onValueChange={(value) => setFilters(prev => ({ ...prev, owner: value }))}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Owner" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All Owners</SelectItem>
              <SelectItem value="Unassigned">Unassigned</SelectItem>
              {getUniqueValues('owner').filter(owner => owner !== 'Unassigned').map(owner => (
                <SelectItem key={owner} value={owner}>{owner}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Clear Filters */}
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilters}
            className="text-gray-500"
          >
            Clear Filters
          </Button>
        </div>

        {/* Column Visibility Toggle */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto">
              <Settings2 className="mr-2 h-4 w-4" />
              View
              <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[150px]">
            <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {columns.map((column) => (
              <DropdownMenuCheckboxItem
                key={column.key}
                className="capitalize"
                checked={visibleColumns[column.key as keyof typeof visibleColumns]}
                onCheckedChange={() => toggleColumn(column.key)}
              >
                {column.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Results Count */}
      <div className="text-sm text-gray-500">
        Showing {filteredAlerts.length} of {alerts.length} alerts
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map(column => (
                visibleColumns[column.key as keyof typeof visibleColumns] && (
                  <TableHead key={column.key} className={column.width}>
                    {column.label}
                  </TableHead>
                )
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAlerts.map((alert) => (
              <TableRow key={alert.id} className="hover:bg-gray-50">
                {/* ID Column */}
                {visibleColumns.id && (
                  <TableCell className="font-mono text-sm">
                    #{alert.id}
                  </TableCell>
                )}

                {/* Severity Column */}
                {visibleColumns.severity && (
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {(() => {
                        const { icon: Icon } = getSeverityIcon(alert.severity)
                        return <Icon className="h-4 w-4" />
                      })()}
                      <span className="text-sm font-medium">{alert.severity}</span>
                    </div>
                  </TableCell>
                )}

                {/* Status Column */}
                {visibleColumns.status && (
                  <TableCell>
                    <Select
                      value={alert.status}
                      onValueChange={(value) => handleFieldEdit(alert.id, 'status', value)}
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
                  </TableCell>
                )}

                {/* Message Column */}
                {visibleColumns.message && (
                  <TableCell className="max-w-md">
                    <div className="truncate" title={alert.message}>
                      {alert.message}
                    </div>
                  </TableCell>
                )}

                {/* Owner Column */}
                {visibleColumns.owner && (
                  <TableCell>
                    <Select
                      value={alert.owner || 'Unassigned'}
                      onValueChange={(value) => handleFieldEdit(alert.id, 'owner', value)}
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
                  </TableCell>
                )}

                {/* Created At Column */}
                {visibleColumns.created_at && (
                  <TableCell className="text-sm text-gray-500">
                    {new Date(alert.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </TableCell>
                )}

                {/* Notes Column */}
                {visibleColumns.notes && (
                  <TableCell className="max-w-xs">
                    <div className="space-y-2">
                      <Textarea
                        value={localNotes[alert.id] !== undefined ? localNotes[alert.id] : (alert.notes || '')}
                        placeholder="Add notes..."
                        onChange={(e) => handleNotesChange(alert.id, e.target.value)}
                        rows={2}
                        className="text-sm"
                      />
                      <Button
                        onClick={() => handleNotesSave(alert.id)}
                        size="sm"
                        className="w-full"
                      >
                        <Save className="h-3 w-3 mr-1" />
                        Save
                      </Button>
                    </div>
                  </TableCell>
                )}

                {/* Actions Column */}
                {visibleColumns.actions && (
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleShowHistory(alert.id)}
                    >
                      <History className="h-4 w-4 mr-1" />
                      Flow
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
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
