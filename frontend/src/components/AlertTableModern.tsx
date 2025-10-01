import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Alert, AlertUpdate } from '../types/alert'
import { AlertHistoryVisualShadcn } from './AlertHistoryVisualShadcn'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from '@/components/ui/table'
import { History, Save, User, AlertTriangle, Clock, MessageSquare, AlertCircle, Info, CheckCircle, Zap } from 'lucide-react'

interface AlertTableModernProps {
  alerts: Alert[]
  onUpdateAlert: (alertId: number, updates: AlertUpdate) => void
  loading: boolean
}

export function AlertTableModern({ alerts, onUpdateAlert, loading }: AlertTableModernProps) {
  const [editingAlert, setEditingAlert] = useState<number | null>(null)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [localNotes, setLocalNotes] = useState<{ [key: number]: string }>({})
  const [historyAlertId, setHistoryAlertId] = useState<number | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const textareaRefs = useRef<{ [key: number]: HTMLTextAreaElement | null }>({})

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
      'new': 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
      'in_progress': 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100',
      'resolved': 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100',
      'closed': 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
    }
    return statusClasses[status as keyof typeof statusClasses] || 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
  }

  const getOwnerBadge = (owner: string) => {
    const ownerClasses = {
      'Unassigned': 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100',
      'ram.goli@databricks.com': 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
      'sarah.johnson@databricks.com': 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100',
      'mike.chen@databricks.com': 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
    }
    return ownerClasses[owner as keyof typeof ownerClasses] || 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
  }

  const getRowBackgroundColor = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'bg-green-50 hover:bg-green-100 border-l-4 border-l-green-400'
      case 'closed':
        return 'hover:bg-gray-100 border-l-4 border-l-gray-400'
      case 'in_progress':
        return 'hover:bg-yellow-100 border-l-4 border-l-yellow-400'
      case 'new':
        return 'hover:bg-red-100 border-l-4 border-l-red-400'
      default:
        return 'hover:bg-gray-50'
    }
  }

  const getRowBackgroundStyle = (status: string) => {
    switch (status) {
      case 'closed':
        return { backgroundColor: '#F8FAFC' }
      case 'in_progress':
        return { backgroundColor: '#FFFBEB' }
      case 'new':
        return { backgroundColor: '#FEF2F2' }
      default:
        return {}
    }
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
    setEditingAlert(null)
    setEditingField(null)
  }

  // Create stable ref callback for each textarea
  const createTextareaRef = useCallback((alertId: number) => {
    return (el: HTMLTextAreaElement | null) => {
      textareaRefs.current[alertId] = el
    }
  }, [])

  const handleNotesSave = (alertId: number) => {
    // Get the current value directly from the textarea
    const textarea = textareaRefs.current[alertId]
    const currentNotes = textarea?.value || ''
    
    onUpdateAlert(alertId, { 
      notes: currentNotes,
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

  // Initialize local notes state when alerts change (for save button state only)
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
    <div className="space-y-6">
      {/* Enhanced Table Container */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-white px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Active Alerts</h3>
              <p className="text-sm text-gray-500 mt-1">Manage and track alert status</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              {alerts.length} alerts
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <Table>
            <TableCaption className="text-left text-sm text-gray-600 mt-4">
              A list of active alerts in your system. Click on status or owner dropdowns to update alert assignments.
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px] hidden sm:table-cell">ID</TableHead>
                <TableHead className="w-[140px]">Severity</TableHead>
                <TableHead className="w-[140px]">Status</TableHead>
                <TableHead className="min-w-[200px] sm:min-w-[250px]">Alert Name</TableHead>
                <TableHead className="w-[180px] hidden md:table-cell">Owner</TableHead>
                <TableHead className="w-[140px] hidden lg:table-cell">Created</TableHead>
                <TableHead className="w-[200px] sm:w-[250px]">Notes</TableHead>
                <TableHead className="w-[120px] text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.map((alert, index) => (
                <TableRow key={alert.id} className={getRowBackgroundColor(alert.status)} style={getRowBackgroundStyle(alert.status)}>
                  <TableCell className="font-medium hidden sm:table-cell">
                    <span className="text-gray-600 font-mono text-sm">
                      #{alert.id}
                    </span>
                  </TableCell>
                  
                  <TableCell>
                    <Select
                      value={alert.severity}
                      onValueChange={(value) => handleFieldEdit(alert.id, 'severity', value)}
                    >
                      <SelectTrigger className="w-full border-0 shadow-none bg-transparent p-0 h-auto">
                        <SelectValue>
                          <div className="flex items-center space-x-2">
                            {(() => {
                              const { icon: Icon } = getSeverityIcon(alert.severity)
                              return <Icon className="h-4 w-4" />
                            })()}
                            <span className="text-sm font-medium">{alert.severity}</span>
                          </div>
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CRITICAL">
                          <div className="flex items-center space-x-2">
                            <AlertTriangle className="h-4 w-4" />
                            <span>Critical</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="HIGH">
                          <div className="flex items-center space-x-2">
                            <AlertCircle className="h-4 w-4" />
                            <span>High</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="MEDIUM">
                          <div className="flex items-center space-x-2">
                            <Info className="h-4 w-4" />
                            <span>Medium</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="LOW">
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="h-4 w-4" />
                            <span>Low</span>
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
                  </TableCell>
                  
                  <TableCell>
                    <Select
                      value={alert.status}
                      onValueChange={(value) => handleFieldEdit(alert.id, 'status', value)}
                    >
                      <SelectTrigger className="w-full border-0 shadow-none bg-transparent p-0 h-auto">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">
                          <div className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm font-medium">
                            New
                          </div>
                        </SelectItem>
                        <SelectItem value="in_progress">
                          <div className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-sm font-medium">
                            In Progress
                          </div>
                        </SelectItem>
                        <SelectItem value="resolved">
                          <div className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm font-medium">
                            Resolved
                          </div>
                        </SelectItem>
                        <SelectItem value="closed">
                          <div className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-medium">
                            Closed
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  
                  <TableCell className="max-w-[200px] sm:max-w-[250px]">
                    <div className="space-y-2">
                      <div className="font-medium text-gray-900">
                        {alert.details?.alert_name || alert.alert_type || 'Alert'}
                      </div>
                      {/* Mobile: Show ID and owner info */}
                      <div className="sm:hidden mt-3 space-y-1">
                        <div className="text-gray-600 font-mono text-xs">
                          #{alert.id}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Owner: {alert.owner ? alert.owner.split('@')[0] : 'Unassigned'}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  
                  <TableCell className="hidden md:table-cell">
                    <Select
                      value={alert.owner || 'Unassigned'}
                      onValueChange={(value) => handleFieldEdit(alert.id, 'owner', value)}
                    >
                      <SelectTrigger className="w-full border-0 shadow-none bg-transparent p-0 h-auto">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Unassigned">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-gray-400" />
                            <span>Unassigned</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="ram.goli@databricks.com">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-blue-500" />
                            <span>Ram Goli</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="sarah.johnson@databricks.com">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-green-500" />
                            <span>Sarah Johnson</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="mike.chen@databricks.com">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-purple-500" />
                            <span>Mike Chen</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  
                  <TableCell className="text-sm hidden lg:table-cell">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {new Date(alert.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(alert.created_at).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                          })}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  
                  <TableCell>
                    <div className="space-y-3">
                      <Textarea
                        key={`notes-${alert.id}`}
                        ref={createTextareaRef(alert.id)}
                        defaultValue={alert.notes ?? ''}
                        placeholder="Add notes about this alert..."
                        rows={2}
                        className="min-h-[60px] resize-none text-sm"
                      />
                      <Button
                        onClick={() => handleNotesSave(alert.id)}
                        size="sm"
                        className="w-full text-xs"
                      >
                        <Save className="h-3 w-3 mr-1" />
                        Save
                      </Button>
                    </div>
                  </TableCell>
                  
                  <TableCell className="text-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleShowHistory(alert.id)}
                      className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300"
                    >
                      <History className="h-4 w-4 mr-2" />
                      View Flow
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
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
