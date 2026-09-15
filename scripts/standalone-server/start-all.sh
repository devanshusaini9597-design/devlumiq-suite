#!/usr/bin/env bash
# Run from the extracted deploy folder on the Linux host (after env files are in place).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"

export NODE_ENV=production

start_one() {
  local name="$1"
  local port="$2"
  local dir="$ROOT/$name"
  if [[ ! -f "$dir/server.js" ]]; then
    # Next sometimes nests under the app folder name
    if [[ -f "$dir/$name/server.js" ]]; then
      dir="$dir/$name"
    elif [[ -f "$ROOT/server.js" && "$name" == "landing" ]]; then
      dir="$ROOT"
    else
      echo "Missing server.js for $name under $dir"
      exit 1
    fi
  fi
  echo "Starting $name on :$port from $dir"
  (cd "$dir" && PORT="$port" HOSTNAME=0.0.0.0 node server.js) &
  echo $! > "$ROOT/$name.pid"
}

# Ports match typical reverse-proxy targets (adjust if host requires different).
start_one landing 3000
start_one ats 3001
start_one hrms 3002

echo "PIDs written to $ROOT/*.pid — proxy domains to these ports."
wait
