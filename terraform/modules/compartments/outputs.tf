output "compartment_ids" {
  description = "Map of compartment name to OCID"
  value       = { for k, v in oci_identity_compartment.this : k => v.id }
}
