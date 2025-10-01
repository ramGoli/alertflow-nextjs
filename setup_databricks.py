#!/usr/bin/env python3
"""
Setup script for Databricks authentication and database connection
Based on Databricks Apps Cookbook: https://apps-cookbook.dev/docs/fastapi/building_endpoints/lakebase/lakebase_orders
"""

import os
import sys
from databricks.sdk.core import Config
from databricks.sdk import WorkspaceClient
import psycopg2
import uuid

def test_databricks_connection():
    """Test Databricks workspace connection"""
    try:
        config = Config(profile="my-env")
        w = WorkspaceClient(config=config)
        
        print("✅ Databricks workspace client initialized successfully")
        print(f"🔗 Connected to: {config.host}")
        print(f"👤 Using profile: my-env")
        
        # Test basic workspace access
        try:
            current_user = w.current_user.me()
            print(f"👤 Current user: {current_user.user_name}")
        except Exception as e:
            print(f"⚠️ Could not get current user: {e}")
        
        return True, w
    except Exception as e:
        print(f"❌ Databricks workspace client not available: {e}")
        print("💡 To enable Databricks connectivity, run:")
        print("   databricks auth login --host https://e2-demo-field-eng.cloud.databricks.com/ --profile my-env")
        return False, None

def test_database_connection(w):
    """Test database connection using Databricks credentials"""
    if not w:
        print("❌ No Databricks workspace client available")
        return False
    
    try:
        # Database configuration
        INSTANCE_NAME = "fe_shared_demo"
        DATABASE = "automated_alerts"
        SCHEMA = "alerts_web"
        TABLE = "alerts"
        
        print(f"🔍 Testing database connection...")
        print(f"   Instance: {INSTANCE_NAME}")
        print(f"   Database: {DATABASE}")
        print(f"   Schema: {SCHEMA}")
        print(f"   Table: {TABLE}")
        
        # Get database instance and credentials
        instance = w.database.get_database_instance(name=INSTANCE_NAME)
        cred = w.database.generate_database_credential(
            request_id=str(uuid.uuid4()), 
            instance_names=[INSTANCE_NAME]
        )
        
        # Test connection
        conn = psycopg2.connect(
            host=instance.read_write_dns,
            dbname=DATABASE,
            user="ram.goli@databricks.com",
            password=cred.token,
            sslmode="require"
        )
        
        # Test query
        cur = conn.cursor()
        cur.execute(f"SELECT COUNT(*) FROM {SCHEMA}.{TABLE}")
        count = cur.fetchone()[0]
        
        print(f"✅ Database connection successful!")
        print(f"📊 Found {count} records in {SCHEMA}.{TABLE}")
        
        cur.close()
        conn.close()
        return True
        
    except Exception as e:
        print(f"❌ Database connection failed: {e}")
        return False

def main():
    """Main setup function"""
    print("🚀 AlertFlow Databricks Setup")
    print("=" * 50)
    
    # Test Databricks connection
    databricks_ok, w = test_databricks_connection()
    
    if databricks_ok:
        # Test database connection
        db_ok = test_database_connection(w)
        
        if db_ok:
            print("\n🎉 Setup completed successfully!")
            print("✅ Databricks workspace: Connected")
            print("✅ Database: Connected")
            print("\n🚀 You can now run the AlertFlow app with Databricks PostgreSQL")
        else:
            print("\n⚠️ Setup partially completed")
            print("✅ Databricks workspace: Connected")
            print("❌ Database: Failed")
            print("\n💡 Check your database permissions and instance configuration")
    else:
        print("\n❌ Setup failed")
        print("❌ Databricks workspace: Not connected")
        print("❌ Database: Not available")
        print("\n💡 Please run: databricks auth login --host https://e2-demo-field-eng.cloud.databricks.com/ --profile my-env")

if __name__ == "__main__":
    main()

