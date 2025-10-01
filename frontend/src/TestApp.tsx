import React from 'react'

function TestApp() {
  return (
    <div className="min-h-screen bg-blue-100 flex items-center justify-center">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-blue-900">AlertFlow Test</h1>
        <p className="text-blue-700">If you can see this, React is working!</p>
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <p className="text-gray-600">This is a test to verify the React app is rendering correctly.</p>
        </div>
      </div>
    </div>
  )
}

export default TestApp

