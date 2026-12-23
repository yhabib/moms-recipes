#!/usr/bin/env bash
# Runs all checks of the repository. `ci.yml` runs this script too.
# Needs icp, ic-wasm and mops on the PATH, and `npm ci` in `frontend/` first.
#
# The checks run in 3 lanes at the same time. The steps of one lane depend on each other:
# - The tests generate the Candid bindings, the type check reads them, and the build writes them again.
# - The backend build installs the Motoko compiler and the packages for the other backend checks.
#
# Usage: scripts/check.sh
set -euo pipefail
cd "$(dirname "$0")/.."

lint() {
  cd frontend
  npm run lint
}

frontend() {
  (cd frontend && npm test && npm run typecheck)
  icp build frontend
}

backend() {
  icp build backend
  cd backend
  # `backend/backend.did` is the committed baseline of the backend interface.
  # If you change the interface on purpose, regenerate the file and commit it.
  "$(mops toolchain bin moc)" --idl $(mops sources) --default-persistent-actors -o "$logs/backend.did" src/main.mo
  diff -u backend.did "$logs/backend.did"
  mops test
}

logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT

lanes=(lint frontend backend)
pids=()
for lane in "${lanes[@]}"; do
  (
    set -e
    "$lane"
    echo "$lane: ${SECONDS}s"
  ) >"$logs/$lane.log" 2>&1 &
  pids+=($!)
done

failed=()
for i in "${!lanes[@]}"; do
  wait "${pids[$i]}" || failed+=("${lanes[$i]}")
  echo "::group::${lanes[$i]}"
  cat "$logs/${lanes[$i]}.log"
  echo "::endgroup::"
done

if [[ ${#failed[@]} -gt 0 ]]; then
  echo "::error::Failed: ${failed[*]}. Open the log group of each one."
  exit 1
fi
echo "All checks passed"
