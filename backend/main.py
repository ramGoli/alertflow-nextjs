import os
import logging
import json
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import psycopg2
from psycopg2.extras import RealDictCursor
try:
    # Try absolute import first (for local development)
    from database_config import DatabaseConnection, get_table_name, is_databricks_available, get_connection_info
except ImportError:
    # Fall back to relative import (for Databricks deployment)
    from .database_config import DatabaseConnection, get_table_name, is_databricks_available, get_connection_info

# --- Logging Setup ---
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)

# --- Pydantic Models ---
class AlertBase(BaseModel):
    alert_id: str
    timestamp: datetime
    alert_type: str
    severity: str
    message: str
    title: str
    details: Optional[dict] = None
    status: str = "new"
    owner: Optional[str] = "Unassigned"
    notes: Optional[str] = ""
    source: Optional[str] = None

class AlertCreate(AlertBase):
    pass

class AlertUpdate(BaseModel):
    status: Optional[str] = None
    owner: Optional[str] = None
    notes: Optional[str] = None
    severity: Optional[str] = None
    changed_by: Optional[str] = None
    change_reason: Optional[str] = None

class AlertHistoryEntry(BaseModel):
    id: int
    alert_id: int
    field_name: str
    old_value: Optional[str]
    new_value: Optional[str]
    changed_by: str
    changed_at: datetime
    change_reason: Optional[str]

class AlertHistoryResponse(BaseModel):
    history: List[AlertHistoryEntry]
    total: int

class Alert(AlertBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# --- Database Configuration ---
# Database connection is now handled by database_config.py
DATABRICKS_AVAILABLE = is_databricks_available()

# --- WebSocket Connection Manager ---
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                # Remove dead connections
                self.active_connections.remove(connection)

manager = ConnectionManager()

# --- History Logging Function ---
async def log_alert_change(alert_id: int, field_name: str, old_value: str, new_value: str, changed_by: str, change_reason: str = None):
    """Log a change to the alert_history table"""
    try:
        with DatabaseConnection() as conn:
            cur = conn.cursor()
            cur.execute("""
                INSERT INTO alerts_web.alert_history 
                (alert_id, field_name, old_value, new_value, changed_by, change_reason)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (alert_id, field_name, old_value, new_value, changed_by, change_reason))
            cur.close()
            logger.info(f"Logged change for alert {alert_id}: {field_name} = {old_value} → {new_value}")
    except Exception as e:
        logger.error(f"Failed to log alert change: {e}")

# --- FastAPI App Setup ---
app = FastAPI(
    title="AlertFlow API",
    description="Real-time alert management system with Databricks integration",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- API Routes ---
@app.get("/api/health")
async def health_check():
    logger.info("Health check at /api/health")
    conn_info = get_connection_info()
    return {
        "status": "healthy", 
        "databricks_available": DATABRICKS_AVAILABLE,
        "database_info": conn_info
    }

@app.get("/api/alerts", response_model=List[Alert])
async def get_alerts(skip: int = 0, limit: int = 100):
    """Get all alerts with pagination"""
    try:
        with DatabaseConnection() as conn:
            cur = conn.cursor(cursor_factory=RealDictCursor)
            table_name = get_table_name()
            cur.execute(f"""
                SELECT id, alert_id, timestamp, alert_type, severity, message, title,
                       alert_name, details, status, owner, notes, source, created_at, updated_at
                FROM {table_name} 
                ORDER BY created_at DESC 
                LIMIT %s OFFSET %s
            """, (limit, skip))
            
            alerts = []
            for row in cur.fetchall():
                alert = dict(row)
                alert['details'] = json.loads(alert['details']) if alert['details'] else None
                alerts.append(Alert(**alert))
            
            cur.close()
            return alerts
    except Exception as e:
        logger.error(f"Error fetching alerts: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/alerts/{alert_id}", response_model=Alert)
async def get_alert(alert_id: int):
    """Get a specific alert by ID"""
    try:
        with DatabaseConnection() as conn:
            cur = conn.cursor(cursor_factory=RealDictCursor)
            table_name = get_table_name()
            cur.execute(f"""
                SELECT id, alert_id, timestamp, alert_type, severity, message, title,
                       alert_name, details, status, owner, notes, source, created_at, updated_at
                FROM {table_name} 
                WHERE id = %s
            """, (alert_id,))
            
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Alert not found")
            
            alert = dict(row)
            alert['details'] = json.loads(alert['details']) if alert['details'] else None
            
            cur.close()
            return Alert(**alert)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching alert {alert_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/alerts/{alert_id}", response_model=Alert)
async def update_alert(alert_id: int, alert_update: AlertUpdate):
    """Update an alert"""
    try:
        with DatabaseConnection() as conn:
            cur = conn.cursor(cursor_factory=RealDictCursor)
            table_name = get_table_name()
            
            # Get current values before updating for history tracking
            cur.execute(f"""
                SELECT status, owner, notes, severity 
                FROM {table_name} 
                WHERE id = %s
            """, (alert_id,))
            current_row = cur.fetchone()
            
            if not current_row:
                raise HTTPException(status_code=404, detail="Alert not found")
            
            current_values = dict(current_row)
            changed_by = alert_update.changed_by or "system"
            change_reason = alert_update.change_reason
            
            # Build dynamic update query
            update_fields = []
            values = []
            
            if alert_update.status is not None:
                update_fields.append("status = %s")
                values.append(alert_update.status)
            
            if alert_update.owner is not None:
                update_fields.append("owner = %s")
                values.append(alert_update.owner)
            
            if alert_update.notes is not None:
                update_fields.append("notes = %s")
                values.append(alert_update.notes)
            
            if alert_update.severity is not None:
                update_fields.append("severity = %s")
                values.append(alert_update.severity)
            
            if not update_fields:
                raise HTTPException(status_code=400, detail="No fields to update")
            
            update_fields.append("updated_at = CURRENT_TIMESTAMP")
            values.append(alert_id)
            
            query = f"""
                UPDATE {table_name} 
                SET {', '.join(update_fields)}
                WHERE id = %s
                RETURNING id, alert_id, timestamp, alert_type, severity, message, title,
                         alert_name, details, status, owner, notes, source, created_at, updated_at
            """
            
            cur.execute(query, values)
            row = cur.fetchone()
            
            if not row:
                raise HTTPException(status_code=404, detail="Alert not found")
            
            # Log changes to history table only when changed_by is provided (manual saves)
            if changed_by and changed_by != "system":
                if alert_update.status is not None and current_values['status'] != alert_update.status:
                    await log_alert_change(
                        alert_id, 
                        'status', 
                        current_values['status'] or '', 
                        alert_update.status, 
                        changed_by, 
                        change_reason
                    )
                
                if alert_update.owner is not None and current_values['owner'] != alert_update.owner:
                    await log_alert_change(
                        alert_id, 
                        'owner', 
                        current_values['owner'] or '', 
                        alert_update.owner, 
                        changed_by, 
                        change_reason
                    )
                
                if alert_update.notes is not None and current_values['notes'] != alert_update.notes:
                    await log_alert_change(
                        alert_id, 
                        'notes', 
                        current_values['notes'] or '', 
                        alert_update.notes, 
                        changed_by, 
                        change_reason
                    )
                
                if alert_update.severity is not None and current_values['severity'] != alert_update.severity:
                    await log_alert_change(
                        alert_id, 
                        'severity', 
                        current_values['severity'] or '', 
                        alert_update.severity, 
                        changed_by, 
                        change_reason
                    )
            
            alert = dict(row)
            alert['details'] = json.loads(alert['details']) if alert['details'] else None
            
            # Create JSON-serializable version for WebSocket broadcast
            alert_serializable = {
                "id": alert['id'],
                "alert_id": alert['alert_id'],
                "timestamp": alert['timestamp'].isoformat() if alert['timestamp'] else None,
                "alert_type": alert['alert_type'],
                "severity": alert['severity'],
                "message": alert['message'],
                "title": alert['title'],
                "alert_name": alert['alert_name'],
                "details": alert['details'],
                "status": alert['status'],
                "owner": alert['owner'],
                "notes": alert['notes'],
                "source": alert['source'],
                "created_at": alert['created_at'].isoformat() if alert['created_at'] else None,
                "updated_at": alert['updated_at'].isoformat() if alert['updated_at'] else None
            }
            
            # Broadcast update to all connected clients
            await manager.broadcast(json.dumps({
                "type": "alert_updated",
                "alert": alert_serializable
            }))
            
            cur.close()
            return Alert(**alert)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating alert {alert_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/alerts/{alert_id}/history", response_model=AlertHistoryResponse)
async def get_alert_history(alert_id: int, skip: int = 0, limit: int = 100):
    """Get alert change history"""
    try:
        with DatabaseConnection() as conn:
            cur = conn.cursor(cursor_factory=RealDictCursor)
            
            # Get total count
            cur.execute("""
                SELECT COUNT(*) as total 
                FROM alerts_web.alert_history 
                WHERE alert_id = %s
            """, (alert_id,))
            total = cur.fetchone()['total']
            
            # Get history entries
            cur.execute("""
                SELECT id, alert_id, field_name, old_value, new_value, 
                       changed_by, changed_at, change_reason
                FROM alerts_web.alert_history 
                WHERE alert_id = %s
                ORDER BY changed_at DESC
                LIMIT %s OFFSET %s
            """, (alert_id, limit, skip))
            
            history_rows = cur.fetchall()
            history = [AlertHistoryEntry(**dict(row)) for row in history_rows]
            
            cur.close()
            
            return AlertHistoryResponse(history=history, total=total)
            
    except Exception as e:
        logger.error(f"Error fetching alert history for {alert_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/stats")
async def get_stats():
    """Get alert statistics"""
    try:
        with DatabaseConnection() as conn:
            cur = conn.cursor(cursor_factory=RealDictCursor)
            table_name = get_table_name()
            
            # Get various statistics
            cur.execute(f"SELECT COUNT(*) as total FROM {table_name}")
            total = cur.fetchone()['total']
            
            cur.execute(f"SELECT COUNT(*) as new_count FROM {table_name} WHERE status = 'new'")
            new_count = cur.fetchone()['new_count']
            
            cur.execute(f"SELECT COUNT(*) as resolved_count FROM {table_name} WHERE status = 'resolved'")
            resolved_count = cur.fetchone()['resolved_count']
            
            cur.execute(f"SELECT COUNT(*) as in_progress_count FROM {table_name} WHERE status = 'in_progress'")
            in_progress_count = cur.fetchone()['in_progress_count']
            
            cur.execute(f"""
                SELECT severity, COUNT(*) as count 
                FROM {table_name} 
                GROUP BY severity
            """)
            severity_stats = {row['severity']: row['count'] for row in cur.fetchall()}
            
            cur.close()
            
            return {
                "total": total,
                "new": new_count,
                "in_progress": in_progress_count,
                "resolved": resolved_count,
                "severity_breakdown": severity_stats
            }
    except Exception as e:
        logger.error(f"Error fetching stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# --- WebSocket Endpoint ---
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo back the message (could be used for client-to-client communication)
            await manager.send_personal_message(f"Echo: {data}", websocket)
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# --- Static Files Setup ---
static_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
os.makedirs(static_dir, exist_ok=True)

app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")

# --- Catch-all for React Routes ---
@app.get("/{full_path:path}")
async def serve_react(full_path: str):
    index_html = os.path.join(static_dir, "index.html")
    if os.path.exists(index_html):
        logger.info(f"Serving React frontend for path: /{full_path}")
        return FileResponse(index_html)
    logger.error("Frontend not built. index.html missing.")
    raise HTTPException(
        status_code=404,
        detail="Frontend not built. Please run 'npm run build' first."
    )