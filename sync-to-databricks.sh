#!/bin/bash

# AlertFlow - Safe Databricks Sync Script
# This script builds the app and syncs only necessary files

set -e  # Exit on any error

DATABRICKS_PATH="/Workspace/Users/ram.goli@databricks.com/databricks_apps/testnode_2025_09_22-17_52/nodejs-fastapi-hello-world-app"

echo "🚀 AlertFlow - Databricks Sync"
echo "================================"

# Check if node_modules exists and warn user
if [ -d "node_modules" ]; then
    echo "⚠️  WARNING: node_modules folder detected!"
    echo "   Size: $(du -sh node_modules | cut -f1)"
    echo ""
fi

# Build the application first
echo "🔨 Step 1: Building application..."
if [ -f "./build.sh" ]; then
    ./build.sh
else
    echo "⚠️  build.sh not found, running manual build..."
    cd frontend && npm ci && npm run build && cd ..
    rm -rf backend/static/* && cp -r frontend/dist/* backend/static/
fi

# Check if exclusion files exist
echo ""
echo "🔍 Step 2: Checking sync configuration..."
if [ -f ".databricks/sync-exclude.txt" ]; then
    echo "✅ Found .databricks/sync-exclude.txt"
    excluded_count=$(wc -l < .databricks/sync-exclude.txt)
    echo "   Excluding $excluded_count patterns"
else
    echo "❌ Missing .databricks/sync-exclude.txt"
    echo "   node_modules WILL be synced!"
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Show what will be synced
echo ""
echo "📁 Step 3: Files to be synced:"
echo "   backend/ (Python server)"
echo "   backend/static/ (built frontend)"
echo "   requirements.txt"
echo "   app.yaml"
echo ""
echo "📁 Files excluded from sync:"
echo "   node_modules/ (~100MB+)"
echo "   frontend/src/ (source code)"
echo "   All development configs"
echo ""

# Confirm before syncing
read -p "🚀 Ready to sync to Databricks? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Sync cancelled."
    exit 0
fi

# Perform the sync
echo ""
echo "🔄 Step 4: Syncing to Databricks..."
echo "Target: $DATABRICKS_PATH"

if command -v databricks &> /dev/null; then
    databricks sync --watch . "$DATABRICKS_PATH"
else
    echo "❌ databricks CLI not found!"
    echo "Install with: pip install databricks-cli"
    exit 1
fi

echo ""
echo "✅ Sync complete!"
echo "🌐 Your AlertFlow app should now be updated in Databricks."

