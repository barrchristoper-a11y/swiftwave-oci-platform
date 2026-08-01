# swiftwave-oci-platform

SwiftWave Cloud Foundation — OCI Landing Zone and Cloud Operations platform. This repository contains Terraform modules, documentation, dashboards, automation scripts, CI/CD workflows, and policies to provision, secure, monitor, and operate OCI environments.

Status: initial skeleton (branch: init/landing-zone)

Quick start

1. Review `docs/` and `terraform/environments/` for environment-specific settings.
2. Populate `terraform/environments/<environment>/terraform.tfvars` with your OCID values and credentials.
3. Run CI pipeline or `terraform plan` in the relevant environment folder after adding secrets.

Repository layout summary:

- `apps/website/` — public landing page and project homepage
- `apps/dashboard/` — React dashboard scaffold for the operational platform
- `apps/api/` — Express backend scaffold for OCI integration and API services
- `docs/` — architecture, operations, and runbooks
- `terraform/` — environments and reusable modules
- `dashboards/` — JSON widgets and queries for dashboards
- `automation/` — Functions and scripts for remediation and reporting
- `ci-cd/` — GitHub Actions workflows for plan/apply and security scans
- `policies/` — IAM and security policy examples

## Local development

### Website

```bash
cd apps/website
# No install required for the static homepage unless you add build tooling.
```

### Dashboard

```bash
cd apps/dashboard
npm install
npm run dev
```

### API

```bash
cd apps/api
npm install
npm start
```

The React dashboard fetches `/api/overview` through the Vite dev proxy.

## Next steps

- Replace placeholder API responses with OCI SDK calls
- Add authentication and authorization
- Add additional dashboard pages for costs, compute, networking, and alerts
- Add Terraform and monitoring integration in `terraform/` and `dashboards/`

License: MIT (see LICENSE)
