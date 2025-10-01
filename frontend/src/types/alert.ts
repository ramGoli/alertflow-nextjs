export interface Alert {
  id: number
  alert_id: string
  timestamp: string
  alert_type: string
  severity: string
  message: string
  title: string
  alert_name: string
  details?: any
  status: string
  owner?: string
  notes?: string
  source?: string
  created_at: string
  updated_at: string
}

export interface Stats {
  total: number
  new: number
  in_progress: number
  resolved: number
  severity_breakdown: Record<string, number>
}

export interface AlertUpdate {
  status?: string
  owner?: string
  notes?: string
  changed_by?: string
  change_reason?: string
}

export interface AlertHistoryEntry {
  id: number
  alert_id: number
  field_name: string
  old_value: string | null
  new_value: string | null
  changed_by: string
  changed_at: string
  change_reason: string | null
}

export interface AlertHistoryResponse {
  history: AlertHistoryEntry[]
  total: number
}

export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'TRIGGERED'
export type Status = 'new' | 'in_progress' | 'resolved' | 'closed'

