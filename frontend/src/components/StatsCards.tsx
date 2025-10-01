import React from 'react'
import { Stats } from '../types/alert'
import { AlertTriangle, Plus, CheckCircle, Clock } from 'lucide-react'

interface StatsCardsProps {
  stats: Stats
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    {
      title: 'Total Alerts',
      value: stats.total,
      icon: AlertTriangle,
      backgroundColor: '#F9F7F4', // Databricks Oat Light
      iconColor: 'text-databricks-navy',
      borderColor: 'border-databricks-oat-medium'
    },
    {
      title: 'New Alerts',
      value: stats.new,
      icon: Plus,
      backgroundColor: '#FEF2F2', // Light red for new alerts
      iconColor: 'text-databricks-lava',
      borderColor: 'border-red-200'
    },
    {
      title: 'In Progress',
      value: stats.in_progress,
      icon: Clock,
      backgroundColor: '#FFFBEB', // Light yellow for in progress
      iconColor: 'text-databricks-lava',
      borderColor: 'border-yellow-200'
    },
    {
      title: 'Resolved',
      value: stats.resolved,
      icon: CheckCircle,
      backgroundColor: '#F0FDF4', // Light green for resolved
      iconColor: 'text-databricks-navy',
      borderColor: 'border-green-200'
    }
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => {
        const IconComponent = card.icon
        return (
          <div 
            key={index} 
            className={`border rounded-lg p-4 hover:shadow-md transition-all duration-200 ${card.borderColor}`}
            style={{ backgroundColor: card.backgroundColor }}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900 leading-none">{card.value}</p>
              </div>
              <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: card.backgroundColor }}>
                <IconComponent className={`h-5 w-5 ${card.iconColor}`} />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

