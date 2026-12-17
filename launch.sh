#!/usr/bin/env bash
# Launches both the rampr server and client for local development.
#
# The crons aren't started here. Run one by hand from its package:
#   npm install && npm run build && npm start

set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Install dependencies if needed, for the client and server only, since the crons run separately.
if [ ! -d "$ROOT_DIR/server/node_modules" ]; then
  echo "Installing server dependencies..."
  (cd "$ROOT_DIR/server" && npm install)
fi
if [ ! -d "$ROOT_DIR/client/node_modules" ]; then
  echo "Installing client dependencies..."
  (cd "$ROOT_DIR/client" && npm install)
fi

# Stops both dev servers, once, on Ctrl-C, a kill, or exit. Each starts through exec, so its PID is npm's own and npm
# passes the signal on to the server.
shutdown() {
  trap - EXIT INT TERM
  echo ""
  echo "Shutting down..."
  kill $SERVER_PID $CLIENT_PID 2>/dev/null || true
  wait $SERVER_PID $CLIENT_PID 2>/dev/null || true
  echo "Done."
}
trap shutdown EXIT INT TERM

# Start server first
echo "Starting API server on port ${PORT:-3001}..."
(cd "$ROOT_DIR/server" && exec npm run dev) &
SERVER_PID=$!

# Brief pause to let the server start
sleep 1

# Start client
echo "Starting client on http://localhost:5173..."
(cd "$ROOT_DIR/client" && exec npm run dev) &
CLIENT_PID=$!

wait
