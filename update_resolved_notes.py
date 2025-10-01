#!/usr/bin/env python3
"""
Script to add realistic resolution notes to resolved alerts
"""

import requests
import json

# Sample resolution notes for different alert types
RESOLUTION_NOTES = {
    "SalesDrop": [
        "RESOLVED: Sales drop was due to planned system maintenance window (2-4 AM EST). Sales resumed normal levels after maintenance completion. No action required.",
        "RESOLVED: Identified as Black Friday traffic spike causing temporary system slowdown. Scaled up infrastructure and sales recovered within 30 minutes.",
        "RESOLVED: Sales drop caused by payment gateway timeout issues. Contacted payment provider, issue resolved on their end. Monitoring for 24h to ensure stability."
    ],
    "Over_Charge_Amount": [
        "RESOLVED: False positive - charges were legitimate bulk orders from enterprise customers. Updated alert threshold from $5,000 to $10,000 to reduce noise.",
        "RESOLVED: Pricing configuration error in product catalog. Fixed decimal point issue in pricing table. Refunded affected customers and updated validation rules.",
        "RESOLVED: Currency conversion bug affecting international orders. Applied hotfix to currency service and reprocessed affected transactions."
    ],
    "minCarSold": [
        "RESOLVED: Low car sales due to end-of-quarter inventory clearance. Expected behavior during Q4 transition. Alert threshold adjusted for seasonal patterns.",
        "RESOLVED: Marketing campaign targeting issue resolved. Updated audience segmentation and relaunched campaigns. Sales metrics back to normal.",
        "RESOLVED: Competitor pricing analysis completed. Adjusted pricing strategy and promotional offers. Sales volume recovering as expected."
    ],
    "maxCarSold": [
        "RESOLVED: High sales volume was due to successful flash sale promotion. Inventory replenished and fulfillment capacity scaled up to handle demand.",
        "RESOLVED: Viral social media post drove unexpected traffic spike. Infrastructure auto-scaled successfully. Monitoring supply chain for stock levels."
    ],
    "default": [
        "RESOLVED: Issue investigated and root cause identified. Appropriate fix applied and monitoring shows normal behavior restored.",
        "RESOLVED: Alert triggered due to temporary service disruption. Service restored and monitoring confirms stable operation.",
        "RESOLVED: Configuration drift detected and corrected. System parameters restored to baseline values."
    ]
}

def get_resolved_alerts():
    """Get all resolved/closed alerts from the API"""
    try:
        response = requests.get('http://localhost:8001/api/alerts')
        response.raise_for_status()
        alerts = response.json()
        
        # Filter for resolved alerts with empty notes
        resolved_alerts = [
            alert for alert in alerts 
            if alert.get('status') == 'closed' and (not alert.get('notes') or alert.get('notes').strip() == '')
        ]
        
        return resolved_alerts
    except Exception as e:
        print(f"Error fetching alerts: {e}")
        return []

def extract_alert_type(alert):
    """Extract the alert type from title or alert_name"""
    title = alert.get('title', '')
    if 'SalesDrop' in title:
        return 'SalesDrop'
    elif 'Over_Charge_Amount' in title:
        return 'Over_Charge_Amount'
    elif 'minCarSold' in title:
        return 'minCarSold'
    elif 'maxCarSold' in title:
        return 'maxCarSold'
    else:
        return 'default'

def update_alert_notes(alert_id, notes):
    """Update an alert's notes via the API"""
    try:
        response = requests.put(
            f'http://localhost:8001/api/alerts/{alert_id}',
            headers={'Content-Type': 'application/json'},
            json={'notes': notes}
        )
        response.raise_for_status()
        return True
    except Exception as e:
        print(f"Error updating alert {alert_id}: {e}")
        return False

def main():
    print("Fetching resolved alerts...")
    resolved_alerts = get_resolved_alerts()
    
    if not resolved_alerts:
        print("No resolved alerts found with empty notes.")
        return
    
    print(f"Found {len(resolved_alerts)} resolved alerts to update")
    
    # Track which notes we've used to avoid duplicates
    used_notes = {}
    
    for i, alert in enumerate(resolved_alerts):
        alert_type = extract_alert_type(alert)
        
        # Get available notes for this alert type
        available_notes = RESOLUTION_NOTES.get(alert_type, RESOLUTION_NOTES['default'])
        
        # Track used notes for this type
        if alert_type not in used_notes:
            used_notes[alert_type] = []
        
        # Find an unused note
        note = None
        for candidate_note in available_notes:
            if candidate_note not in used_notes[alert_type]:
                note = candidate_note
                used_notes[alert_type].append(note)
                break
        
        # If all notes used, cycle back to first one with a suffix
        if not note:
            note = available_notes[0] + f" (Case #{len(used_notes[alert_type]) + 1})"
            used_notes[alert_type].append(note)
        
        print(f"Updating alert {alert['id']} ({alert.get('title', 'Unknown')})...")
        print(f"  Note: {note[:80]}...")
        
        if update_alert_notes(alert['id'], note):
            print(f"  ✅ Successfully updated")
        else:
            print(f"  ❌ Failed to update")
        
        print()
    
    print(f"Completed updating {len(resolved_alerts)} alerts with resolution notes.")

if __name__ == "__main__":
    main()

