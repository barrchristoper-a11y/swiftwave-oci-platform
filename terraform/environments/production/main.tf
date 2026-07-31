// Placeholder Terraform main for production environment

terraform {
  required_version = ">= 1.0.0"
}

provider "oci" {
  # Configure provider via environment variables or profiles
}

# Example: call modules from ../modules

module "compartments" {
  source = "../../modules/compartments"
}
