terraform {
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 4.69"
    }
  }
}

variable "compartments" {
  description = "List of compartment maps to create: [{ name = "prod" , description = "Production" , vcn = true }, ...]"
  type        = list(any)
}

variable "tenancy_ocid" {
  description = "OCID of the tenancy where compartments will be created"
  type        = string
}

resource "oci_identity_compartment" "this" {
  for_each    = { for c in var.compartments : c.name => c }
  compartment_id = var.tenancy_ocid
  name           = each.value.name
  description    = each.value.description
  is_accessible  = lookup(each.value, "is_accessible", true)
  lifecycle {
    prevent_destroy = lookup(each.value, "prevent_destroy", false)
  }
  freeform_tags = lookup(each.value, "freeform_tags", null)
}

output "compartment_ids" {
  value = { for k, v in oci_identity_compartment.this : k => v.id }
}
