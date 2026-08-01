// Placeholder Terraform main for production environment

terraform {
  required_version = ">= 1.0.0"
}

provider "oci" {
  # Configure provider via environment variables or profiles
}

# Example: call the compartments module with a basic set
module "compartments" {
  source = "../../modules/compartments"
  tenancy_ocid = var.tenancy_ocid
  compartments = [
    { name = "production" , description = "Production compartment", prevent_destroy = true },
    { name = "staging" , description = "Staging compartment" },
    { name = "development" , description = "Development compartment" },
    { name = "shared-services" , description = "Shared Services" },
    { name = "clients" , description = "Clients" }
  ]
}

variable "tenancy_ocid" {
  description = "OCID of the tenancy"
  type = string
}

variable "region" {
  description = "OCI region"
  type = string
  default = "ca-montreal-1"
}
