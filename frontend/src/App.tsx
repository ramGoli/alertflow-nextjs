import { useState, useEffect, useCallback } from 'react'
import { DataTable } from './components/DataTable'
import { StatsCards } from './components/StatsCards'
import { Header } from './components/Header'
import { Alert, Stats } from './types/alert'

function App() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // WebSocket connection for real-time updates (temporarily disabled)
  // const { socket, isConnected } = useWebSocket('ws://localhost:5173/ws')

  // Fetch alerts from API
  const fetchAlerts = useCallback(async () => {
    try {
      const response = await fetch('/api/alerts')
      if (!response.ok) throw new Error('Failed to fetch alerts')
      const data = await response.json()
      setAlerts(data)
    } catch (err) {
      console.error('Error fetching alerts:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch alerts')
    }
  }, [])

  // Fetch statistics from API
  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch('/api/stats')
      if (!response.ok) throw new Error('Failed to fetch stats')
      const data = await response.json()
      setStats(data)
    } catch (err) {
      console.error('Error fetching stats:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch stats')
    }
  }, [])

  // Update alert function with optimistic updates
  const updateAlert = useCallback(async (alertId: number, updates: any) => {
    // Store original values for potential rollback
    let originalAlert: Alert | null = null
    setAlerts(prev => {
      const updated = prev.map(alert => {
        if (alert.id === alertId) {
          originalAlert = { ...alert } // Store original for rollback
          return { ...alert, ...updates } // Optimistic update
        }
        return alert
      })
      return updated
    })

    try {
      const response = await fetch(`/api/alerts/${alertId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      })
      
      if (!response.ok) {
        throw new Error('Failed to update alert')
      }

      // Server update successful - optionally sync with server response
      const updatedAlert = await response.json()
      setAlerts(prev => prev.map(alert => 
        alert.id === alertId ? updatedAlert : alert
      ))
    } catch (err) {
      console.error('Failed to update alert:', err)
      
      // Rollback to original state on error
      if (originalAlert) {
        setAlerts(prev => prev.map(alert => 
          alert.id === alertId ? originalAlert! : alert
        ))
      }
      
      setError(err instanceof Error ? err.message : 'Failed to update alert')
    }
  }, [])

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError(null)
      await Promise.all([fetchAlerts(), fetchStats()])
      setLoading(false)
    }
    loadData()
  }, [fetchAlerts, fetchStats])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-gray-900">Loading AlertFlow</h2>
            <p className="text-gray-600">Setting up your alert management dashboard...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-red-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <h2 className="text-xl font-semibold text-red-900">Error Loading AlertFlow</h2>
          <p className="text-red-600">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
        {stats && <StatsCards stats={stats} />}
        
        {/* Databricks Dashboard */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Alert Analytics Dashboard</h2>
            <p className="text-gray-600 text-sm">Owner workload and alert distribution insights</p>
          </div>
          <div className="p-0">
            <iframe
              src="https://e2-demo-field-eng.cloud.databricks.com/embed/dashboardsv3/01f09a2296eb19c4ac3f88eacf5c55a6?o=1444828305810485"
              width="100%"
              height="600"
              frameBorder="0"
              className="w-full"
              title="Databricks Alert Analytics Dashboard"
            />
          </div>
        </div>
        
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Alert Management</h2>
              <p className="text-gray-600 text-sm sm:text-base">Monitor and manage system alerts in real-time</p>
            </div>
          </div>
          
          <DataTable 
            data={alerts} 
            onUpdateAlert={updateAlert}
            loading={loading}
          />
        </div>
      </main>
    </div>
  )
}

export default App