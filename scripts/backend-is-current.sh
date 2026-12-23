#!/usr/bin/env bash
# Exits with 0 only if the backend canister already runs the code of this commit.
# Then an upgrade changes nothing, and the deploy can skip it.
# The canister holds the commit of its last upgrade in its `service:git:sha` metadata.
# Only a controller can read it. If something is not clear, the script exits with 1.
#
# Usage: scripts/backend-is-current.sh <environment> [identity]
set -euo pipefail
cd "$(dirname "$0")/.."

icp_args=(-e "$1")
if [[ -n "${2:-}" ]]; then
  icp_args+=(--identity "$2")
fi

# Each path that can change the wasm, the settings or the upgrade of the backend.
inputs=(backend icp.yaml scripts/upgrade-backend.sh .github/actions/setup-tools)

deployed=$(icp canister metadata backend service:git:sha "${icp_args[@]}")
# A build with local changes has the suffix `+dirty`.
if [[ ! $deployed =~ ^[0-9a-f]{40}$ ]]; then
  echo "The deployed backend commit is not usable: $deployed"
  exit 1
fi

# The checkout of the CI has only one commit.
if ! git cat-file -e "$deployed^{commit}" 2>/dev/null; then
  git fetch --quiet origin "$deployed"
fi

if ! git diff --exit-code --stat "$deployed" HEAD -- "${inputs[@]}"; then
  echo "The backend changed since $deployed"
  exit 1
fi

status=$(icp canister status backend --json "${icp_args[@]}" | jq -r '.status')
if [[ $status != "Running" ]]; then
  echo "The backend is $status, not Running"
  exit 1
fi

echo "The backend did not change since $deployed"
