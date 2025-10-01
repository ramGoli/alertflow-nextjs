#!/usr/bin/env python3
"""
Configuration file for AlertFlow
Environment variables and settings
"""

import os

# Databricks Configuration
DATABRICKS_INSTANCE_NAME = os.getenv("DATABRICKS_INSTANCE_NAME", "fe_shared_demo")
DATABRICKS_DATABASE = os.getenv("DATABRICKS_DATABASE", "automated_alerts")
DATABRICKS_SCHEMA = os.getenv("DATABRICKS_SCHEMA", "alerts_web")
DATABRICKS_TABLE = os.getenv("DATABRICKS_TABLE", "alerts")

# Local PostgreSQL Fallback
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/alertflow")

# Databricks Profile
DATABRICKS_PROFILE = os.getenv("DATABRICKS_PROFILE", "my-env")

# Application Settings
DEBUG = os.getenv("DEBUG", "true").lower() == "true"
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))

