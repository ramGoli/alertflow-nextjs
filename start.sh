#!/bin/bash

# AlertFlow Startup Script
# This script starts both the FastAPI backend and React frontend

echo "🚀 Starting AlertFlow Application..."

# Check if we're in the right directory
if [ ! -f "requirements.txt" ]; then
    echo "❌ Please run this script from the AlertFlow root directory"
    exit 1
fi

# Function to check if a port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        echo "⚠️  Port $1 is already in use"
        return 1
    else
        return 0
    fi
}

# Kill existing processes on our ports
echo "🧹 Cleaning up existing processes..."
pkill -f "uvicorn.*main:app" 2>/dev/null || true
pkill -f "vite.*--port.*3000" 2>/dev/null || true

# Wait a moment for processes to clean up
sleep 2

# Check ports
if ! check_port 8000; then
    echo "❌ Port 8000 is still in use. Please free it up and try again."
    exit 1
fi

if ! check_port 3000; then
    echo "❌ Port 3000 is still in use. Please free it up and try again."
    exit 1
fi

# Install Python dependencies
echo "📦 Installing Python dependencies..."
pip3 install -r requirements.txt

# Test Databricks connection
echo "🔍 Testing Databricks connection..."
python3 setup_databricks.py

# Initialize database (only if using local PostgreSQL)
if ! python3 -c "from backend.database_config import DATABRICKS_AVAILABLE; exit(0 if DATABRICKS_AVAILABLE else 1)" 2>/dev/null; then
    echo "🗄️  Initializing local database..."
    cd backend
    python3 init_db.py
    cd ..
else
    echo "✅ Using Databricks PostgreSQL - skipping local database initialization"
fi

# Start FastAPI backend in background
echo "🐍 Starting FastAPI backend on port 8000..."
cd backend
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
cd ..

# Wait for backend to start
echo "⏳ Waiting for backend to start..."
sleep 5

# Check if backend is running
if ! curl -s http://localhost:8000/api/health > /dev/null; then
    echo "❌ Backend failed to start"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

echo "✅ Backend is running on http://localhost:8000"

# Start React frontend
echo "⚛️  Starting React frontend on port 3000..."
cd frontend
npm install
npm run dev &
FRONTEND_PID=$!
cd ..

# Wait for frontend to start
echo "⏳ Waiting for frontend to start..."
sleep 10

# Check if frontend is running
if ! curl -s http://localhost:3000 > /dev/null; then
    echo "❌ Frontend failed to start"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit 1
fi

echo "✅ Frontend is running on http://localhost:3000"

echo ""
echo "🎉 AlertFlow is now running!"
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend API: http://localhost:8000"
echo "📚 API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all services"

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Stopping AlertFlow..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    echo "✅ AlertFlow stopped"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Wait for user to stop
wait

