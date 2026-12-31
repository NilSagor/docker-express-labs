#!/usr/bin/env bash
# express-01-docker — objective gate.
# Run from the project directory, with the container up.
#   ./verify.sh            # expects container "express-01" on host port 8080
#   NAME=foo PORT=9090 ./verify.sh
set -uo pipefail

NAME="${NAME:-express-01}"
PORT="${PORT:-8080}"
IMAGE="${IMAGE:-express-01:1.0}"
fail=0

ok() { printf 'PASS  %s\n' "$1"; }
no() { printf 'FAIL  %s\n' "$1"; fail=1; }

echo "--- image ---"
if docker image inspect "$IMAGE" >/dev/null 2>&1; then
  ok "image $IMAGE exists"
  size=$(docker image inspect -f '{{.Size}}' "$IMAGE")
  printf '      size: %s bytes (%.1f MB)\n' "$size" "$(echo "$size" | awk '{print $1/1000000}')"
else
  no "image $IMAGE missing"
fi

echo "--- container ---"
if docker inspect -f '{{.State.Running}}' "$NAME" 2>/dev/null | grep -q true; then
  ok "container $NAME is running"
else
  no "container $NAME is not running (docker start $NAME)"
fi

if [ "$(docker inspect -f '{{.Config.User}}' "$NAME" 2>/dev/null)" != "" ]; then
  ok "container runs as non-root (User=$(docker inspect -f '{{.Config.User}}' "$NAME"))"
else
  no "container User is empty — running as root"
fi

echo "--- reachability ---"
body=$(curl -fsS --max-time 3 "localhost:$PORT/" 2>/dev/null) || body=""
if [ -n "$body" ]; then
  ok "GET localhost:$PORT/ responded"
  printf '      %s\n' "$body"
else
  no "GET localhost:$PORT/ failed (nothing listening, or app crashed — docker logs $NAME)"
fi

cid=$(docker inspect -f '{{.Id}}' "$NAME" 2>/dev/null | cut -c1-12)
if [ -n "$cid" ] && printf '%s' "$body" | grep -q "$cid"; then
  ok "hostname in response matches container id prefix ($cid)"
elif [ -n "$cid" ]; then
  no "hostname in response does not match $cid — you may be talking to the host app, not the container"
fi

code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "localhost:$PORT/health" 2>/dev/null || echo "000")
if [ "$code" = "200" ]; then ok "/health -> 200"; else no "/health -> $code"; fi

echo "--- port mapping ---"
mapping=$(docker port "$NAME" 3000/tcp 2>/dev/null || true)
if [ -n "$mapping" ]; then
  ok "3000/tcp published as: $mapping"
  case "$mapping" in
    0.0.0.0:*|:::*) printf '      note: bound to all interfaces — 127.0.0.1:PORT:3000 is the safer default\n' ;;
  esac
else
  no "3000/tcp is not published"
fi

echo "--- image config ---"
printf '      Cmd:  %s\n' "$(docker image inspect -f '{{json .Config.Cmd}}' "$IMAGE" 2>/dev/null)"
printf '      User: %s\n' "$(docker image inspect -f '{{.Config.User}}' "$IMAGE" 2>/dev/null)"
case "$(docker image inspect -f '{{json .Config.Cmd}}' "$IMAGE" 2>/dev/null)" in
  '["node","server.js"]') ok "exec-form CMD — SIGTERM will reach your handler" ;;
  *) printf '      check: shell-form CMD means sh is PID 1 and docker stop will time out\n' ;;
esac

echo
if [ "$fail" -eq 0 ]; then
  echo "ALL CHECKS PASSED"
else
  echo "SOME CHECKS FAILED"
fi
exit "$fail"
#（注：内容由AI生成）
