# express-02-docker

Containerization and image optimization benchmark for a Node.js (`v24.24.0`) + Express microservice (`linux/arm64`).

## Project Files
* `server.js` — Express HTTP server reading `PORT` and `APP_VERSION` from environment variables.
* `Dockerfile.naive` — Unoptimized baseline (`node:24`, runs as `root`, copies all files before `npm install`).
* `Dockerfile` — Production-ready build (`node:24-alpine`, layer-cached dependencies, non-root `node` user, `ARG`/`ENV` injection, `ENTRYPOINT` + `CMD`).
* `.dockerignore` — Excludes `node_modules`, `.git`, `.env*`, `Dockerfile*`, and `*.md` from the build context (~101B).

---

## Base Image & Optimization Benchmark

| Image Tag | Base Image | Disk Size | RootFS Layers | Runtime User | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `express-02:naive` | `node:24` | `1.14 GB` | `11` | `root` | Full Debian + compilers; code edits bust `npm install` cache |
| `express-02:node-24` | `node:24` | `1.14 GB` | `13` | `node` | Layer-cached + non-root, but bloated base OS |
| `express-02:node-24-slim` | `node:24-slim` | `254 MB` | `10` | `node` | Minimal Debian (`glibc`); ~4.5x smaller than `node:24` |
| `express-02:node-24-alpine` | `node:24-alpine` | `172 MB` | `9` | `node` | Minimal Alpine (`musl`); **~6.6x smaller** than naive |

---

## Quick Start

### Build Production Image
```bash
docker build --build-arg APP_VERSION=1.2.3 --build-arg BUILD_NOTE="release" -t express-02:v123 .
```

### Run Container
```bash
docker run -d --name e02 -p 3001:3000 express-02:v123
curl -s localhost:3001/
```

### Clean Up
```bash
docker rm -f e02
```
