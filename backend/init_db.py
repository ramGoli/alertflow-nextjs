#!/usr/bin/env python3
"""
Database initialization script for AlertFlow
Creates the alerts table if it doesn't exist
"""

import os
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/alertflow")

def init_database():
    """Initialize the database with the alerts table"""
    try:
        # Connect to PostgreSQL
        conn = psycopg2.connect(DATABASE_URL)
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cur = conn.cursor()
        
        # Create alerts table
        create_table_sql = """
        CREATE TABLE IF NOT EXISTS alerts (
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
        """
        
        cur.execute(create_table_sql)
        print("✅ Alerts table created successfully")
        
        # Create indexes for better performance
        indexes = [
            "CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at DESC);",
            "CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity);",
            "CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);",
            "CREATE INDEX IF NOT EXISTS idx_alerts_owner ON alerts(owner);",
        ]
        
        for index_sql in indexes:
            cur.execute(index_sql)
        
        print("✅ Database indexes created successfully")
        
        # Insert some sample data for testing
        sample_data = [
            {
                'alert_id': 'alert_001',
                'timestamp': '2024-01-15 10:30:00+00',
                'alert_type': 'data_quality',
                'severity': 'HIGH',
                'message': 'Data quality check failed for table users',
                'details': '{"table": "users", "check": "null_values", "count": 15}',
                'status': 'new',
                'owner': 'Unassigned',
                'notes': '',
                'source': 'databricks_sql_alert'
            },
            {
                'alert_id': 'alert_002',
                'timestamp': '2024-01-15 11:15:00+00',
                'alert_type': 'performance',
                'severity': 'MEDIUM',
                'message': 'Query execution time exceeded threshold',
                'details': '{"query_id": "q123", "duration": 45.2, "threshold": 30}',
                'status': 'in_progress',
                'owner': 'ram.goli@databricks.com',
                'notes': 'Investigating slow query performance',
                'source': 'databricks_sql_alert'
            },
            {
                'alert_id': 'alert_003',
                'timestamp': '2024-01-15 12:00:00+00',
                'alert_type': 'system',
                'severity': 'CRITICAL',
                'message': 'Database connection pool exhausted',
                'details': '{"pool_size": 100, "active_connections": 100, "waiting": 25}',
                'status': 'new',
                'owner': 'Unassigned',
                'notes': '',
                'source': 'system_monitor'
            }
        ]
        
        insert_sql = """
        INSERT INTO alerts (alert_id, timestamp, alert_type, severity, message, details, status, owner, notes, source)
        VALUES (%(alert_id)s, %(timestamp)s, %(alert_type)s, %(severity)s, %(message)s, %(details)s, %(status)s, %(owner)s, %(notes)s, %(source)s)
        ON CONFLICT (alert_id) DO NOTHING;
        """
        
        for alert in sample_data:
            cur.execute(insert_sql, alert)
        
        print("✅ Sample data inserted successfully")
        
        cur.close()
        conn.close()
        
        print("🎉 Database initialization completed successfully!")
        
    except Exception as e:
        print(f"❌ Database initialization failed: {e}")
        raise

if __name__ == "__main__":
    init_database()

