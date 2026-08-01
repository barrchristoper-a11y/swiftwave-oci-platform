variable "compartments" {
  description = "Array of compartments to create"
  type        = list(any)
}

variable "tenancy_ocid" {
  description = "The tenancy OCID"
  type        = string
}
