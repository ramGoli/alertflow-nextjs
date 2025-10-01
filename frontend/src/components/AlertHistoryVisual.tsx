import React, { useState, useEffect } from 'react'
import { AlertHistoryEntry, AlertHistoryResponse } from '../types/alert'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, User, FileText, Clock, ArrowDown } from 'lucide-react'

interface AlertHistoryVisualProps {
  alertId: number
  isOpen: boolean
  onClose: () => void
}

export function AlertHistoryVisual({ alertId, isOpen, onClose }: AlertHistoryVisualProps) {
  const [history, setHistory] = useState<AlertHistoryEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && alertId) {
      fetchHistory()
    }
  }, [isOpen, alertId])

  const fetchHistory = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/alerts/${alertId}/history`)
      if (!response.ok) {
        throw new Error('Failed to fetch alert history')
      }
      const data: AlertHistoryResponse = await response.json()
      setHistory(data.history)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch history')
    } finally {
      setLoading(false)
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return {
      relative: formatDistanceToNow(date, { addSuffix: true }),
      absolute: date.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      })
    }
  }

  const getChangeIcon = (fieldName: string) => {
    const iconMap: Record<string, string> = {
      'status': '🔄',
      'owner': '👤',
      'notes': '📝'
    }
    return iconMap[fieldName] || '📋'
  }

  const getChangeColor = (fieldName: string) => {
    const colorMap: Record<string, string> = {
      'status': '#3b82f6', // Blue
      'owner': '#8b5cf6', // Purple
      'notes': '#10b981'  // Green
    }
    return colorMap[fieldName] || '#6b7280'
  }

  const getChangeDescription = (entry: AlertHistoryEntry) => {
    const fieldName = entry.field_name === 'status' ? 'Status' : 
                     entry.field_name === 'owner' ? 'Owner' : 'Notes'
    const oldValue = entry.old_value || 'None'
    const newValue = entry.new_value || 'None'
    
    if (entry.field_name === 'status') {
      return `Status changed from "${oldValue}" to "${newValue}"`
    } else if (entry.field_name === 'owner') {
      return `Owner changed from "${oldValue}" to "${newValue}"`
    } else if (entry.field_name === 'notes') {
      if (oldValue === 'None') {
        return `Notes added: "${newValue}"`
      } else if (newValue === 'None') {
        return `Notes removed: "${oldValue}"`
      } else {
        return `Notes updated from "${oldValue}" to "${newValue}"`
      }
    }
    
    return `${fieldName} changed from "${oldValue}" to "${newValue}"`
  }

  if (!isOpen) return null

  return (
    <div className="alert-history-overlay" onClick={onClose}>
      <div className="alert-history-modal visual-modal" onClick={(e) => e.stopPropagation()}>
        <div className="alert-history-header">
          <h2>Alert History Flow</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>
        
        <div className="alert-history-content">
          {loading && (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading history...</p>
            </div>
          )}
          
          {error && (
            <div className="error-state">
              <p>❌ {error}</p>
              <button onClick={fetchHistory} className="retry-button">
                Try Again
              </button>
            </div>
          )}
          
          {!loading && !error && history.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <h3>No History Found</h3>
              <p>This alert hasn't been modified yet.</p>
            </div>
          )}
          
          {!loading && !error && history.length > 0 && (
            <div className="visual-timeline">
              {history.map((entry, index) => {
                const timeInfo = formatTimestamp(entry.changed_at)
                const changeColor = getChangeColor(entry.field_name)
                const changeIcon = getChangeIcon(entry.field_name)
                const isLast = index === history.length - 1
                
                return (
                  <div key={entry.id} className="visual-entry">
                    <div className="entry-node" style={{ borderColor: changeColor }}>
                      <div className="node-icon" style={{ backgroundColor: changeColor }}>
                        {changeIcon}
                      </div>
                      <div className="node-content">
                        <div className="change-description">
                          {getChangeDescription(entry)}
                        </div>
                        <div className="change-meta">
                          <span className="change-by">by {entry.changed_by}</span>
                          <span 
                            className="change-time"
                            title={timeInfo.absolute}
                          >
                            {timeInfo.relative}
                          </span>
                        </div>
                        {entry.change_reason && (
                          <div className="change-reason">
                            💬 {entry.change_reason}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {!isLast && (
                      <div className="flow-arrow">
                        <div className="arrow-line" style={{ backgroundColor: changeColor }}></div>
                        <div className="arrow-head" style={{ borderTopColor: changeColor }}></div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Simple distance formatter
function formatDistanceToNow(date: Date, options: { addSuffix: boolean }): string {
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  
  if (diffInSeconds < 60) {
    return options.addSuffix ? 'just now' : 'less than a minute'
  }
  
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) {
    return options.addSuffix ? `${diffInMinutes} minutes ago` : `${diffInMinutes} minutes`
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) {
    return options.addSuffix ? `${diffInHours} hours ago` : `${diffInHours} hours`
  }
  
  const diffInDays = Math.floor(diffInHours / 24)
  return options.addSuffix ? `${diffInDays} days ago` : `${diffInDays} days`
}
