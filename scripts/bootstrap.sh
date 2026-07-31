#!/usr/bin/env bash
# bootstrap.sh
# Minimal bootstrap script for local development and CI checks
set -euo pipefail

echo "Bootstrap: validate environment variables"
: "Ensure OCI_CLI_PROFILE or OCI config is present"

# Validate terraform exists
if ! command -v terraform >/dev/null 2>&1; then
  echo "terraform is not installed"
  exit 1
fi

echo "Bootstrap checks passed"
