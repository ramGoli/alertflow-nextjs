import React, { useState, useRef, useEffect } from 'react'
import { Alert, AlertUpdate } from '../types/alert'
import { AlertHistoryVisual } from './AlertHistoryVisual'

interface AlertTableProps {
  alerts: Alert[]
  onUpdateAlert: (alertId: number, updates: AlertUpdate) => void
  loading: boolean
}

export function AlertTable({ alerts, onUpdateAlert, loading }: AlertTableProps) {
  const [editingAlert, setEditingAlert] = useState<number | null>(null)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [localNotes, setLocalNotes] = useState<{ [key: number]: string }>({})
  const [historyAlertId, setHistoryAlertId] = useState<number | null>(null)
  const [showHistory, setShowHistory] = useState(false)

  const getSeverityBadge = (severity: string) => {
    const severityClasses = {
      'CRITICAL': 'severity-critical',
      'HIGH': 'severity-high',
      'MEDIUM': 'severity-medium',
      'LOW': 'severity-low',
      'TRIGGERED': 'severity-triggered'
    }
    return severityClasses[severity as keyof typeof severityClasses] || 'severity-default'
  }

  const getStatusBadge = (status: string) => {
    const statusClasses = {
      'new': 'status-new',
      'in_progress': 'status-in-progress',
      'resolved': 'status-resolved',
      'closed': 'status-closed'
    }
    return statusClasses[status as keyof typeof statusClasses] || 'status-default'
  }

  const getOwnerBadge = (owner: string) => {
    const ownerClasses = {
      'ram.goli@databricks.com': 'owner-ram',
      'sarah.johnson@databricks.com': 'owner-sarah',
      'mike.chen@databricks.com': 'owner-mike',
      'Unassigned': 'owner-unassigned'
    }
    return ownerClasses[owner as keyof typeof ownerClasses] || 'owner-default'
  }

  const handleFieldEdit = (alertId: number, field: string, value: string) => {
    // Include user attribution for field changes
    const fieldDisplayName = field === 'owner' ? 'Owner' : field === 'status' ? 'Status' : field
    onUpdateAlert(alertId, { 
      [field]: value,
      changed_by: 'ram.goli@databricks.com', // TODO: Get from user context
      change_reason: `${fieldDisplayName} updated via dropdown`
    })
    setEditingAlert(null)
    setEditingField(null)
  }

  const handleOwnerChange = (alertId: number, newOwner: string) => {
    handleFieldEdit(alertId, 'owner', newOwner)
  }

  const handleStatusChange = (alertId: number, newStatus: string) => {
    handleFieldEdit(alertId, 'status', newStatus)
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

  const handleNotesChange = (alertId: number, newNotes: string) => {
    // Update local state immediately for responsive UI
    setLocalNotes(prev => ({
      ...prev,
      [alertId]: newNotes
    }))
  }

  const handleNotesSave = (alertId: number) => {
    // Save notes with user attribution
    onUpdateAlert(alertId, { 
      notes: localNotes[alertId] || '',
      changed_by: 'ram.goli@databricks.com', // TODO: Get from user context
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


  if (loading) {
    return (
      <div className="alert-table-loading">
        <div className="spinner"></div>
        <p>Loading alerts...</p>
      </div>
    )
  }

  if (alerts.length === 0) {
    return (
      <div className="alert-table-empty">
        <div className="empty-icon">📭</div>
        <h3>No alerts found</h3>
        <p>Alerts will appear here when they are created.</p>
      </div>
    )
  }

  return (
    <div className="alert-table-container">
      <table className="alert-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Alert Name</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Created</th>
            <th>Owner</th>
            <th>Notes</th>
            <th>History</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id} className={`alert-row status-${alert.status}`}>
              <td className="alert-id">
                <span className="id-badge">#{alert.id}</span>
              </td>
              
              <td className="alert-name">
                <div className="alert-name-content">
                  <div className="alert-title">
                    {alert.details?.alert_name || alert.alert_type}
                  </div>
                  <div className="alert-message">{alert.message}</div>
                </div>
              </td>
              
              <td className="alert-severity">
                <span className={`severity-badge ${getSeverityBadge(alert.severity)}`}>
                  {alert.severity}
                </span>
              </td>
              
              <td className="alert-status">
                <select
                  className={`status-select ${getStatusBadge(alert.status)}`}
                  value={alert.status}
                  onChange={(e) => handleStatusChange(alert.id, e.target.value)}
                >
                  <option value="new">New</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </td>
              
              <td className="alert-created">
                <div 
                  className="time-display"
                  title={new Date(alert.created_at).toLocaleString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: true
                  })}
                >
                  {new Date(alert.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true
                  })}
                </div>
              </td>
              
              <td className="alert-owner">
                <select
                  className={`owner-select ${getOwnerBadge(alert.owner || 'Unassigned')}`}
                  value={alert.owner || 'Unassigned'}
                  onChange={(e) => handleOwnerChange(alert.id, e.target.value)}
                >
                  <option value="Unassigned">Unassigned</option>
                  <option value="ram.goli@databricks.com">Ram Goli</option>
                  <option value="sarah.johnson@databricks.com">Sarah Johnson</option>
                  <option value="mike.chen@databricks.com">Mike Chen</option>
                </select>
              </td>
              
              <td className="alert-notes">
                <div className="notes-container">
                  <textarea
                    className="notes-textarea"
                    value={localNotes[alert.id] !== undefined ? localNotes[alert.id] : (alert.notes || '')}
                    placeholder="Add notes..."
                    onChange={(e) => handleNotesChange(alert.id, e.target.value)}
                    rows={2}
                  />
                  <button
                    className="notes-save-button"
                    onClick={() => handleNotesSave(alert.id)}
                    title="Save notes"
                  >
                    💾 Save
                  </button>
                </div>
              </td>
              
              <td className="alert-history">
                <button
                  className="history-button"
                  onClick={() => handleShowHistory(alert.id)}
                  title="View alert history flow"
                >
                  🔄 Flow
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {showHistory && historyAlertId && (
        <AlertHistoryVisual
          alertId={historyAlertId}
          isOpen={showHistory}
          onClose={handleCloseHistory}
        />
      )}
    </div>
  )
}

