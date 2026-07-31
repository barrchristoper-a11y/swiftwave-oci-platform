# swiftwave-oci-platform

SwiftWave Cloud Foundation — OCI Landing Zone and Cloud Operations platform. This repository contains Terraform modules, documentation, dashboards, automation scripts, CI/CD workflows, and policies to provision, secure, monitor, and operate OCI environments.

Status: initial skeleton (branch: init/landing-zone)

Quick start

1. Review docs/ and terraform/environments/ for environment-specific settings.
2. Populate terraform/environments/<environment>/terraform.tfvars with your OCID values and credentials.
3. Run CI pipeline or `terraform plan` in the relevant environment folder after adding secrets.

Repository layout summary:

- docs/ — architecture, operations, and dashboard runbooks
- terraform/ — environments and reusable modules
- dashboards/ — JSON widgets and queries for dashboards
- automation/ — Functions and scripts for remediation and reporting
- ci-cd/ — GitHub Actions workflows for plan/apply and security scans
- policies/ — IAM and security policy examples

License: MIT (see LICENSE)
