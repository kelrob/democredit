#!/bin/sh
set -e

echo "[start] running migrations..."
node migrate.js

echo "[start] starting server..."
exec node dist/src/server.js
