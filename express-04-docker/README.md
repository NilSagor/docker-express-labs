# express-04-docker: Multi-Container Networking & Isolation

A three-container Node.js (`v26` Alpine) + PostgreSQL 16 + Redis 7 stack configured with plain `docker run` across two isolated user-defined networks (`frontend` and `--internal` `backend`).

```text
host :3001 ──► [api] ── frontend (normal user-defined bridge)
                 │
                 └──── backend (--internal bridge) ──► [postgres]  [redis]
```

---

## Architecture Questions & Answers

### 1. Why does `docker create`, then `docker network connect`, then `docker start` avoid startup errors?
`docker run` only accepts a single `--network` flag. If you start the container on `frontend` first and attach `backend` afterward, `node src/server.js` immediately attempts to connect to `postgres` and `redis` before those DNS records exist in `127.0.0.11`. Creating the container first (`docker create`), attaching the second network (`docker network connect backend api`), and then starting it (`docker start api`) ensures both virtual interfaces (`eth0`, `eth1`) and embedded DNS entries are active before the application process boots.

### 2. Why does the API need `frontend` for `-p` to work?
A `--internal` network (`backend`) has no default gateway route and blocks all external traffic by design, so published host ports cannot route traffic into it. Attaching `api` to `frontend` (a standard user-defined bridge with external routing) provides the gateway interface required for `-p 3001:3000` to expose the API to the host while keeping `postgres` and `redis` completely isolated on `backend`.

---

## Port Publishing: `EXPOSE` vs. `-p` vs. `-P`

| Mechanism | Where it lives | Opens a host port? | Interface Binding |
| :--- | :--- | :--- | :--- |
| `EXPOSE 3000` | `Dockerfile` metadata | **No** (documentation & `-P` hint only) | Container internal network only |
| `-p 3001:3000` | `docker run` flag | **Yes**, explicit port (`3001`) | `0.0.0.0` (all host interfaces) |
| `-p 127.0.0.1:3001:3000` | `docker run` flag | **Yes**, explicit port (`3001`) | `127.0.0.1` (local Mac loopback only) |
| `-P` | `docker run` flag | **Yes**, random high port (`49xxx+`) for every `EXPOSE` | `0.0.0.0` (all host interfaces) |

---

## Quick Start

```bash
# 1. Build API image
docker build -t express-04:1.0 .

# 2. Create networks & Postgres volume
docker network create frontend
docker network create --internal backend
docker volume create pgdata

# 3. Start Postgres & Redis on internal backend only
docker run -d --name postgres --network backend \
  -e POSTGRES_USER=app -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=app \
  -v pgdata:/var/lib/postgresql/data \
  postgres:16-alpine

docker run -d --name redis --network backend redis:7-alpine

# 4. Create dual-homed API container, connect backend, and start
docker create --name api --network frontend -p 3001:3000 \
  -e DATABASE_URL=postgres://app:secret@postgres:5432/app \
  -e REDIS_URL=redis://redis:6379 \
  express-04:1.0
docker network connect backend api
docker start api
```

---

## Verification Checklist ("Done When")

| Check | Command | Expected Output |
| :--- | :--- | :--- |
| **API reachable from host** | `curl -s -o /dev/null -w '%{http_code}\n' localhost:3001/ready` | `200` |
| **Database not published** | `docker port postgres` | *(empty output)* |
| **Database refused on localhost** | `nc -zv -w 2 localhost 5432` | `Connection refused` |
| **Names resolve inside** | `curl -s localhost:3001/net` | `postgres` and `redis` map to `172.x` IPs; `eth0` & `eth1` listed |
| **API on two networks** | `docker inspect -f '{{json .NetworkSettings.Networks}}' api` | Both `frontend` and `backend` keys present |
| **DB blocked from internet** | `docker exec postgres ping -c1 -W2 1.1.1.1` | `Network is unreachable` |
| **Frontend isolated from DB** | `docker run --rm --network frontend alpine ping -c1 postgres` | `ping: bad address 'postgres'` |
| **Container healthy** | `docker inspect -f '{{.State.Health.Status}}' api` | `healthy` |

---

## Troubleshooting & macOS Notes

* **macOS vs. Linux Host-to-Container IP Routing:** On native Linux, a host process can route directly to a container's `172.x.0.x` bridge IP even without `-p`. On macOS (Docker Desktop), container bridge subnets live inside the Linux VM, so `nc -zv "$PG_IP" 5432` fails with `Network is unreachable`. Using `--internal` plus omitting `-p` enforces strict isolation across **both** macOS and Linux.
* **`docker image inspect` requires a local image:** Unlike `docker run`, `docker image inspect <image>` does not pull from Docker Hub automatically—run `docker pull <image>` first.
* **API returns `503` on `/ready`:** Check `docker logs api` and verify all three containers appear under `docker network inspect backend`. If Redis took a moment to initialize, run `docker restart api`.
* **Port `3001` already allocated:** Change the host side of the mapping (`-p 3009:3000`).