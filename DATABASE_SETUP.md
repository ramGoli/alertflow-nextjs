# Database Setup for AlertFlow

This document explains how to set up the database connection for AlertFlow, including both Databricks PostgreSQL and local PostgreSQL options.

## Overview

AlertFlow supports two database configurations:

1. **Databricks PostgreSQL** (Recommended) - Direct connection to Databricks hosted PostgreSQL
2. **Local PostgreSQL** (Fallback) - Local PostgreSQL database for development

## Databricks PostgreSQL Setup (Recommended)

### Prerequisites

- Databricks workspace access
- Databricks CLI installed
- Appropriate permissions for database access

### Step 1: Install Databricks CLI

```bash
pip install databricks-cli
```

### Step 2: Authenticate with Databricks

```bash
databricks auth login --host https://e2-demo-field-eng.cloud.databricks.com/ --profile my-env
```

### Step 3: Test Connection

```bash
python3 setup_databricks.py
```

### Step 4: Run AlertFlow

```bash
./start.sh
```

## Local PostgreSQL Setup (Fallback)

If Databricks is not available, AlertFlow will automatically fall back to local PostgreSQL.

### Prerequisites

- PostgreSQL installed locally
- Database created

### Step 1: Install PostgreSQL

**macOS:**
```bash
brew install postgresql
brew services start postgresql
```

**Ubuntu/Debian:**
```bash
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### Step 2: Create Database

```bash
createdb alertflow
```

### Step 3: Update Configuration

Edit `config.py` to set your local database URL:

```python
DATABASE_URL = "postgresql://username:password@localhost:5432/alertflow"
```

### Step 4: Initialize Database

```bash
cd backend
python3 init_db.py
cd ..
```

### Step 5: Run AlertFlow

```bash
./start.sh
```

## Configuration

### Environment Variables

You can override default settings using environment variables:

```bash
export DATABRICKS_INSTANCE_NAME="fe_shared_demo"
export DATABRICKS_DATABASE="automated_alerts"
export DATABRICKS_SCHEMA="alerts_web"
export DATABRICKS_TABLE="alerts"
export DATABRICKS_PROFILE="my-env"
export DATABASE_URL="postgresql://user:password@localhost:5432/alertflow"
```

### Database Schema

The alerts table has the following structure:

```sql
CREATE TABLE alerts (
    id SERIAL PRIMARY KEY,
    alert_id VARCHAR(255) UNIQUE NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    alert_type VARCHAR(255) NOT NULL,
    severity VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    details JSONB,
    status VARCHAR(50) DEFAULT 'new',
    owner VARCHAR(255) DEFAULT 'Unassigned',
    notes TEXT DEFAULT '',
    source VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Troubleshooting

### Databricks Connection Issues

1. **Authentication Error:**
   ```bash
   databricks auth login --host https://your-workspace-url --profile my-env
   ```

2. **Permission Error:**
   - Check if you have database access permissions
   - Verify the instance name is correct

3. **Network Error:**
   - Check your network connection
   - Verify the workspace URL is accessible

### Local PostgreSQL Issues

1. **Connection Refused:**
   ```bash
   brew services start postgresql  # macOS
   sudo systemctl start postgresql  # Linux
   ```

2. **Database Not Found:**
   ```bash
   createdb alertflow
   ```

3. **Permission Denied:**
   - Check PostgreSQL user permissions
   - Update DATABASE_URL with correct credentials

## API Endpoints

Once running, you can access:

- **Health Check:** `GET /api/health`
- **Alerts:** `GET /api/alerts`
- **Stats:** `GET /api/stats`
- **API Docs:** `GET /docs`

## References

- [Databricks Apps Cookbook](https://apps-cookbook.dev/docs/fastapi/building_endpoints/lakebase/lakebase_orders)
- [Databricks SDK Documentation](https://docs.databricks.com/dev-tools/sdk/python.html)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

