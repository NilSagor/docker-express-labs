# express-03-docker: Data Persistence, Volumes & Compose Watch

A Node.js (`v26` LTS) + Express JSON-backed Notes API demonstrating Docker storage lifecycles, non-root permissions, backup/restore automation, and Docker Compose live-reload workflows.

## ⚠️ Troubleshooting & Critical Warnings

* **NEVER run `docker compose down -v` in production:** Adding the `-v` flag permanently deletes the `notes-data` named volume along with your containers. Always use plain `docker compose down` to stop containers while preserving your data.
* **macOS `node --watch` Bind Mounts:** Docker Desktop on macOS does not always forward host filesystem (`inotify`) events into Linux containers over bind mounts. If `node --watch` does not reload on save, use `docker compose -f compose.yml -f compose.dev.yml watch` to sync file edits directly into the container.
* **Linux Bind-Mount Permissions (`EACCES`):** On Linux hosts where your user UID is not `1000` (the container's `node` user), bind-mounted host folders may throw `EACCES`. Fix with `sudo chown -R 1000:1000 ./data` or run with `--user "$(id -u):$(id -g)"`.

---

## Project Structure

```text
express-03-docker/
├── src/
│   └── server.js          # Express API with atomic writes (.tmp -> rename) & promise lock
├── scripts/
│   ├── backup.sh          # Read-only sidecar tar.gz archive of a Docker volume
│   └── restore.sh         # Extracts tar.gz backup into a fresh Docker volume
├── backups/               # Local .tar.gz archives (gitignored)
├── Dockerfile             # node:26-alpine, non-root node user, /data & /cache pre-chowned
├── compose.yml            # Production-like Compose stack (named volume + tmpfs)
├── compose.dev.yml        # Development overrides (bind mounts + Compose Watch)
└── .dockerignore          # Excludes node_modules, .git, data*, backups, and compose files
```

---

## Quick Start

### 1. Production-Like Mode (Named Volume + `tmpfs`)

```bash
# Start service on host port 3001 -> container port 3000
docker compose up -d --build

# Check health status
docker compose ps

# Create and read notes
curl -s -X POST localhost:3001/notes -H 'content-type: application/json' -d '{"text":"hello compose"}'
curl -s localhost:3001/notes

# Stop containers safely (keeps notes-data volume intact)
docker compose down
```

### 2. Development Mode (Bind Mount + Compose Watch)

```bash
docker compose -f compose.yml -f compose.dev.yml up -d
docker compose -f compose.yml -f compose.dev.yml watch
```

### 3. Backup & Disaster Recovery

```bash
# Back up live named volume to ./backups/
docker stop notes
./scripts/backup.sh notes-data
docker start notes

# Restore archive into a clean volume
./scripts/restore.sh backups/notes-data-<timestamp>.tar.gz notes-data-restored