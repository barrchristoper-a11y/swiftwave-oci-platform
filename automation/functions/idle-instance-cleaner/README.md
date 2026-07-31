# Idle instance cleaner

This function identifies and stops (or tags) compute instances that have been idle for a configurable period.

Implementation notes:
- Trigger: scheduled or Event Rule (metric-based)
- Action: tag instance and stop; optionally snapshot boot volume before stopping
- Integrations: OCI Functions, Notifications
