import React from 'react'
import alertflowLogo from '../assets/alertflow-logo.png'

export function Header() {
  return (
    <header className="bg-databricks-navy shadow-sm border-b border-databricks-navy">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 sm:space-x-4">
            <div className="flex items-center space-x-2 sm:space-x-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center">
                <img 
                  src={alertflowLogo} 
                  alt="AlertFlow Logo" 
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl object-contain"
                />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-databricks-oat-light">AlertFlow</h1>
                <p className="text-xs sm:text-sm text-databricks-oat-medium hidden sm:block">Real-time Alert Management</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

