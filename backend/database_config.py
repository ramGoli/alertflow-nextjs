#!/usr/bin/env python3
"""
Database configuration for AlertFlow with Databricks PostgreSQL support
Based on Databricks Apps Cookbook: https://apps-cookbook.dev/docs/fastapi/building_endpoints/lakebase/lakebase_orders
"""

import os
import psycopg2
from psycopg2.extras import RealDictCursor
from psycopg2 import pool
from databricks.sdk.core import Config
from databricks.sdk import WorkspaceClient
import uuid
import logging
import sys
import threading
from datetime import datetime, timedelta

# Add parent directory to path to import config
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import (
    DATABRICKS_INSTANCE_NAME, 
    DATABRICKS_DATABASE, 
    DATABRICKS_SCHEMA, 
    DATABRICKS_TABLE,
    DATABASE_URL as LOCAL_DATABASE_URL,
    DATABRICKS_PROFILE
)

logger = logging.getLogger(__name__)

class DatabaseConnectionManager:
    _instance = None
    _lock = threading.Lock()
    
    def __new__(cls):
        with cls._lock:
            if cls._instance is None:
                cls._instance = super(DatabaseConnectionManager, cls).__new__(cls)
                cls._instance._initialize()
            return cls._instance
    
    def _initialize(self):
        self._pool = None
        self._last_token_refresh = None
        self._last_token = None
        self._workspace_client = None
        self._databricks_available = False
        self._initialize_workspace_client()
    
    def _initialize_workspace_client(self):
        try:
            config = Config(profile=DATABRICKS_PROFILE)
            self._workspace_client = WorkspaceClient(config=config)
            self._databricks_available = True
            logger.info("✅ Databricks workspace client initialized successfully")
            logger.info(f"🔗 Connected to: {config.host}")
            logger.info(f"👤 Using profile: {DATABRICKS_PROFILE}")
        except Exception as e:
            logger.warning(f"⚠️ Databricks workspace client not available: {e}")
            logger.info("🔄 Running in local development mode with local PostgreSQL")
            self._workspace_client = None
            self._databricks_available = False
    
    def _should_refresh_token(self):
        if not self._last_token_refresh:
            return True
        # Refresh token if it's older than 45 minutes (tokens typically expire after 1 hour)
        return (datetime.now() - self._last_token_refresh) > timedelta(minutes=45)
    
    def _refresh_token(self):
        if not self._databricks_available:
            return None
            
        try:
            cred = self._workspace_client.database.generate_database_credential(
                request_id=str(uuid.uuid4()), 
                instance_names=[DATABRICKS_INSTANCE_NAME]
            )
            self._last_token = cred.token
            self._last_token_refresh = datetime.now()
            logger.info("✅ Successfully refreshed Databricks token")
            return cred.token
        except Exception as e:
            logger.error(f"❌ Failed to refresh Databricks token: {e}")
            return None
    
    def _create_connection_pool(self):
        if not self._databricks_available:
            logger.info("🔄 Creating local PostgreSQL connection pool")
            try:
                self._pool = psycopg2.pool.SimpleConnectionPool(
                    minconn=1,
                    maxconn=5,
                    dsn=LOCAL_DATABASE_URL
                )
                logger.info("✅ Local PostgreSQL connection pool created")
                return True
            except Exception as e:
                logger.error(f"❌ Local connection pool creation failed: {e}")
                return False
        
        try:
            # Get fresh token and database instance
            token = self._refresh_token()
            if not token:
                raise Exception("Failed to get Databricks token")
                
            instance = self._workspace_client.database.get_database_instance(name=DATABRICKS_INSTANCE_NAME)
            
            # Close existing pool if it exists
            if self._pool:
                try:
                    self._pool.closeall()
                except:
                    pass
            
            # Create new pool with fresh token
            self._pool = psycopg2.pool.SimpleConnectionPool(
                minconn=1,
                maxconn=3,  # Lower for Databricks to avoid rate limits
                host=instance.read_write_dns,
                dbname=DATABRICKS_DATABASE,
                user="ram.goli@databricks.com",
                password=token,
                sslmode="require"
            )
            
            logger.info(f"✅ Databricks PostgreSQL connection pool created: {DATABRICKS_DATABASE}.{DATABRICKS_SCHEMA}.{DATABRICKS_TABLE}")
            return True
            
        except Exception as e:
            logger.error(f"❌ Databricks PostgreSQL connection pool creation failed: {e}")
            logger.info("🔄 Falling back to local PostgreSQL pool")
            
            # Fallback to local database pool
            try:
                self._pool = psycopg2.pool.SimpleConnectionPool(
                    minconn=1,
                    maxconn=5,
                    dsn=LOCAL_DATABASE_URL
                )
                logger.info("✅ Local PostgreSQL fallback connection pool created")
                return True
            except Exception as e:
                logger.error(f"❌ Local database fallback pool also failed: {e}")
                return False
    
    def get_connection(self):
        with self._lock:
            # Check if we need to refresh token and recreate pool
            if self._databricks_available and self._should_refresh_token():
                self._create_connection_pool()
            
            # Create initial pool if needed
            if self._pool is None:
                if not self._create_connection_pool():
                    return None
            
            try:
                conn = self._pool.getconn()
                if conn:
                    conn.autocommit = False
                    return conn
                else:
                    logger.error("❌ No available connections in pool")
                    return None
            except Exception as e:
                logger.error(f"❌ Failed to get connection from pool: {e}")
                # If we get auth error, recreate pool with fresh token
                if "Invalid authorization" in str(e) and self._databricks_available:
                    if self._create_connection_pool():
                        try:
                            conn = self._pool.getconn()
                            if conn:
                                conn.autocommit = False
                                return conn
                        except:
                            pass
                return None
    
    def return_connection(self, conn):
        if self._pool and conn:
            try:
                self._pool.putconn(conn)
            except Exception as e:
                logger.error(f"❌ Failed to return connection to pool: {e}")

# Global connection manager instance
_connection_manager = DatabaseConnectionManager()

class DatabaseConnection:
    """Context manager for database connections"""
    def __init__(self):
        self.conn = None
        
    def __enter__(self):
        self.conn = _connection_manager.get_connection()
        if not self.conn:
            raise Exception("Failed to get database connection")
        return self.conn
        
    def __exit__(self, exc_type, exc_val, exc_tb):
        if self.conn:
            if exc_type:
                try:
                    self.conn.rollback()
                except:
                    pass
            else:
                try:
                    self.conn.commit()
                except:
                    pass
            _connection_manager.return_connection(self.conn)

def get_table_name():
    """Get the full table name based on current connection type"""
    if _connection_manager._databricks_available:
        return f"{DATABRICKS_SCHEMA}.{DATABRICKS_TABLE}"
    else:
        return "alerts"  # Local table name

def is_databricks_available():
    """Check if Databricks connection is available"""
    return _connection_manager._databricks_available

def get_connection_info():
    """Get current connection information for debugging"""
    if _connection_manager._databricks_available:
        return {
            "type": "databricks_postgresql",
            "instance": DATABRICKS_INSTANCE_NAME,
            "database": DATABRICKS_DATABASE,
            "schema": DATABRICKS_SCHEMA,
            "table": DATABRICKS_TABLE,
            "full_table": f"{DATABRICKS_SCHEMA}.{DATABRICKS_TABLE}",
            "last_token_refresh": _connection_manager._last_token_refresh.isoformat() if _connection_manager._last_token_refresh else None
        }
    else:
        return {
            "type": "local_postgresql",
            "database_url": LOCAL_DATABASE_URL,
            "table": "alerts"
        }