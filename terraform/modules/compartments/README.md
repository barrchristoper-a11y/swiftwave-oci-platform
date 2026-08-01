Terraform module `compartments`

This module creates OCI compartments from a list.

Usage example:

module "compartments" {
  source = "github.com/barrchristoper-a11y/swiftwave-oci-platform//terraform/modules/compartments"
  tenancy_ocid = var.tenancy_ocid
  compartments = [
    { name = "production", description = "Production" },
    { name = "staging", description = "Staging" },
  ]
}

Notes:
- Provide credentials via environment variables or OCI config (~/.oci/config).
- Do not commit private keys or secrets to the repository.
