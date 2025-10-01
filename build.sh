#!/bin/bash

echo "🚀 Building AlertFlow for production deployment..."

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
npm ci

# Build the frontend
echo "🔨 Building frontend..."
npm run build:frontend

echo "📁 Built assets are now in: backend/static/"

echo "✅ Build complete! Ready for deployment."
echo "📁 Static files are in: backend/static/"
echo "🚫 node_modules will be excluded from deployment"
