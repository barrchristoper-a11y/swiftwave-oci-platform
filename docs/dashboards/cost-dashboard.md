# Cost Dashboard Runbook

This document contains the recommended widgets, queries, and runbook for the Cost Analysis dashboard.

Recommended widgets:
- Monthly spend trend (last 12 months)
- Spend by compartment (stacked bar)
- Spend by service (top-N table)
- Top cost resources (table with resource links)
- Budget gauge
- Cost by tag (client_id)

Automation: export Cost CSV monthly to Object Storage and feed to billing-engine/collectors.
