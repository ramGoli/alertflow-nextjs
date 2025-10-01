import React, { useState, useEffect } from 'react'
import { AlertHistoryEntry, AlertHistoryResponse } from '../types/alert'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, User, FileText, Clock, ArrowDown, Loader2 } from 'lucide-react'

interface AlertHistoryVisualShadcnProps {
  alertId: number
  isOpen: boolean
  onClose: () => void
}

export function AlertHistoryVisualShadcn({ alertId, isOpen, onClose }: AlertHistoryVisualShadcnProps) {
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

  const getIconAndColor = (fieldName: string) => {
    switch (fieldName) {
      case 'status':
        return { icon: CheckCircle, color: 'text-blue-600', bgColor: 'bg-blue-100' }
      case 'owner':
        return { icon: User, color: 'text-purple-600', bgColor: 'bg-purple-100' }
      case 'notes':
        return { icon: FileText, color: 'text-green-600', bgColor: 'bg-green-100' }
      default:
        return { icon: CheckCircle, color: 'text-gray-600', bgColor: 'bg-gray-100' }
    }
  }

  const getChangeDescription = (entry: AlertHistoryEntry) => {
    const { field_name, old_value, new_value } = entry
    switch (field_name) {
      case 'status':
        return `Status changed from '${old_value || 'N/A'}' to '${new_value || 'N/A'}'`
      case 'owner':
        return `Owner changed from '${old_value || 'Unassigned'}' to '${new_value || 'Unassigned'}'`
      case 'notes':
        if (!old_value && new_value) return `Notes added: '${new_value}'`
        if (old_value && !new_value) return `Notes cleared (was: '${old_value}')`
        return `Notes updated from '${old_value}' to '${new_value}'`
      default:
        return `${field_name} changed`
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return {
      display: date.toLocaleString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZoneName: 'short'
      }),
      full: date.toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZoneName: 'long'
      })
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Alert History Flow #{alertId}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Loading history...</span>
            </div>
          )}
          
          {error && (
            <div className="text-center py-8">
              <p className="text-red-600 mb-4">Error: {error}</p>
              <button 
                onClick={fetchHistory}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Retry
              </button>
            </div>
          )}
          
          {!loading && !error && history.length === 0 && (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">🤷‍♀️</div>
              <h3 className="text-lg font-semibold mb-2">No history found</h3>
              <p className="text-gray-500">This alert has no recorded changes yet.</p>
            </div>
          )}
          
          {!loading && !error && history.length > 0 && (
            <div className="space-y-4">
              {history.map((entry, index) => {
                const { icon: Icon, color, bgColor } = getIconAndColor(entry.field_name)
                const description = getChangeDescription(entry)
                const { display, full } = formatTimestamp(entry.changed_at)

                return (
                  <div key={entry.id} className="relative">
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start space-x-4">
                          <div className={`p-2 rounded-full ${bgColor}`}>
                            <Icon className={`h-5 w-5 ${color}`} />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                <Badge variant="outline" className="text-xs">
                                  {entry.field_name}
                                </Badge>
                                <span className="text-sm text-gray-500">
                                  by {entry.changed_by}
                                </span>
                              </div>
                              <div className="text-sm text-gray-500 cursor-help" title={full}>
                                {display}
                              </div>
                            </div>
                            
                            <p className="text-sm font-medium mb-2">{description}</p>
                            
                            {entry.change_reason && (
                              <div className="bg-gray-100 p-3 rounded-md">
                                <p className="text-sm italic">"{entry.change_reason}"</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    {index < history.length - 1 && (
                      <div className="flex justify-center my-2">
                        <ArrowDown className="h-4 w-4 text-gray-400" />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
