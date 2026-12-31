# express-01-docker — answer key

**Open this only at Stage 5, and at Stage 3 under the 15-minute rule (one phase at a time).**

Read the phase you're stuck on, close the file, then go back to your own build. If you read it top to bottom in Stage 3 you've replaced the exercise with a tutorial.

---

## Phase 1 — Prove the tools

```bash
docker version                 # Client + Server, both non-empty
docker info | head -20         # Server endpoint / storage driver / cgroup
docker context ls              # desktop-linux (or default) is active
docker pull nginx:alpine       # optional warm-up, unrelated to the app
docker image ls nginx
```

What `docker version` proves: the CLI is a client that dials a daemon over a socket (`/var/run/docker.sock` on Linux, a VM socket on Docker Desktop for Mac). If the Client section prints and the Server section errors, the CLI works and the daemon doesn't.

---

## Phase 2 — Build the app on the host

```bash
mkdir express-01-docker && cd express-01-docker
git init
npm init -y
npm install express          # creates package-lock.json — needed by npm ci
```

`server.js`:

```js
const express = require('express');
const os = require('os');

const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) =>
  res.json({ message: 'Hello from express-01-docker', hostname: os.hostname() })
);
app.get('/health', (req, res) =>
  res.json({ status: 'ok', uptime: process.uptime() })
);

const server = app.listen(port, () => console.log(`listening on ${port}`));

process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing');
  server.close(() => {
    console.log('closed cleanly');
    process.exit(0);
  });
});
```

Run it in **a second terminal**, not backgrounded in a script:

```bash
node server.js
# other terminal:
curl -s localhost:3000/ ; echo
curl -s localhost:3000/health ; echo
```

Job control (`node server.js &` then `kill %1`) only behaves in interactive bash. In a script or in fish, use a second terminal or `node server.js & echo $! > .pid`.

---

## Phase 3 — Containerize

`.dockerignore`:

```
node_modules
.git
npm-debug.log
.env
Dockerfile
.dockerignore
```

`Dockerfile`:

```dockerfile
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server.js ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

```bash
docker build -t express-01:1.0 .
docker image ls express-01
docker history express-01:1.0          # layers, in build order, top = last
docker image inspect express-01:1.0 | grep -i '"User"\|"Cmd"'
```

Why the order matters: `COPY package*.json` before `COPY server.js` means editing `server.js` reuses the `npm ci` layer. Swap those two lines and every code change re-installs dependencies — that's express-02's exercise, but doing it wrong here once makes it stick.

Why `CMD ["node", "server.js"]` and not `CMD node server.js`: exec form makes node PID 1, so SIGTERM reaches your handler. Shell form puts `/bin/sh` at PID 1; sh doesn't forward signals, so the container waits the full 10s and gets SIGKILLed. `docker stop` will show you the difference in Stage 6.

---

## Phase 4 — Run and publish a port

```bash
docker run -d --name express-01 -p 127.0.0.1:8080:3000 express-01:1.0
curl -s localhost:8080/ ; echo
curl -s localhost:8080/health ; echo
docker ps
docker port express-01                 # 3000/tcp -> 127.0.0.1:8080
```

Compare the `hostname` in the JSON with the container ID from `docker ps` — same 12 hex chars. That's the proof you're talking to the container and not to something else on the host.

`-p 8080:3000` binds `0.0.0.0` (every interface). `-p 127.0.0.1:8080:3000` binds loopback only. Reach for the loopback form by default; this is the habit that keeps you out of trouble later.

---

## Phase 5 — Get inside and inspect

```bash
docker ps -a
docker logs express-01
docker logs --tail 20 --timestamps express-01
docker exec express-01 sh -c 'whoami; ps -o pid,comm; env | grep -i node; wget -qO- localhost:3000/health'
docker port express-01
docker inspect express-01 | head -40
docker inspect -f '{{.State.Status}} {{.State.Pid}} {{.NetworkSettings.IPAddress}}' express-01
docker stats --no-stream express-01
docker top express-01
```

`docker exec -it` needs a TTY, so it belongs in your own terminal — inside a script it prints "the input device is not a TTY" and exits.

`whoami` printing `node` is the non-root check. `ps` showing node at PID 1 is the signal check.

---

## Phase 6 — Stop and delete

```bash
time docker stop express-01     # ~0s with the SIGTERM handler, ~10s without
docker logs express-01          # "SIGTERM received, closing" / "closed cleanly"
docker start express-01
time docker stop express-01
docker rm express-01
docker image ls
docker rmi express-01:1.0
```

`stop` = SIGTERM, grace period (10s default), then SIGKILL. `kill` = SIGKILL immediately. `rm -f` = kill then remove. Grabbing `docker stop` timing as a number is the cheapest way to know whether your app shuts down cleanly.

---

## Phase 7 — Registry round trip (GHCR)

Docker Hub works too, but GHCR is what express-10 will use, so use it here.

```bash
# GitHub PAT with write:packages
echo "$GHCR_PAT" | docker login ghcr.io -u "$GITHUB_USER" --password-stdin

docker tag express-01:1.0 ghcr.io/$GITHUB_USER/express-01:1.0
docker push ghcr.io/$GITHUB_USER/express-01:1.0
docker inspect --format='{{index .RepoDigests 0}}' ghcr.io/$GITHUB_USER/express-01:1.0
# -> ghcr.io/you/express-01@sha256:abc...

docker rmi express-01:1.0 ghcr.io/$GITHUB_USER/express-01:1.0
docker run -d --name express-01 -p 127.0.0.1:8080:3000 \
  ghcr.io/$GITHUB_USER/express-01@sha256:abc...
curl -s localhost:8080/health ; echo
docker rm -f express-01
```

The point of pulling by `@sha256` is that the tag was only ever a pointer. Push `:1.0` twice with different code and the digest changes while the tag doesn't — that's why supply-chain work signs digests, not tags.

---

## Drills

### A. Decompose `docker run`
```bash
docker create --name e1 -p 127.0.0.1:8080:3000 express-01:1.0
docker inspect -f '{{.State.Status}}' e1      # created
docker start e1
docker inspect -f '{{.State.Status}} {{.State.Pid}}' e1
docker logs e1
docker rm -f e1
```
`run` = `create` + `start` + (without `-d`) attach.

### B. PID 1 and signals
```bash
docker run -d --name sig express-01:1.0
time docker stop sig                              # fast — handler exists
docker logs sig

# now the failure mode: shell form
docker run -d --name sig2 express-01:1.0 sh -c 'node server.js'
docker exec sig2 ps -o pid,comm                   # sh is PID 1, node is a child
time docker stop sig2                             # full 10s, then SIGKILL
docker logs sig2                                  # no "SIGTERM received"
docker rm -f sig sig2
```

### C. Exit codes and restart policy
```bash
docker run --rm express-01:1.0 node -e 'process.exit(7)'; echo "exit=$?"

docker run -d --name boom --restart on-failure:2 express-01:1.0 node -e 'process.exit(1)'
sleep 5
docker inspect -f '{{.RestartCount}} {{.State.ExitCode}} {{.State.Status}}' boom
docker stop boom
sleep 3
docker inspect -f '{{.RestartCount}}' boom        # unchanged — manual stop suppresses restart
docker rm -f boom
```

### D. Port scope and EXPOSE
```bash
docker run -d --name p1 -p 8080:3000 express-01:1.0
docker port p1            # 0.0.0.0:8080 — all interfaces
docker inspect -f '{{json .Config.ExposedPorts}}' p1
docker rm -f p1
```
`EXPOSE 3000` in the Dockerfile is documentation plus a default for `-P`. It publishes nothing. Only `-p` binds a host port.

### E. State machine
```bash
docker run -d --name sm express-01:1.0
docker pause sm && docker ps --filter status=paused
docker unpause sm
docker stop sm && docker ps -a --filter name=sm
docker start sm
docker wait sm          # blocks, prints the exit code when it dies
docker rm -f sm
```

### F. Digest round trip
Covered in Phase 7. The extra check: `docker pull repo@sha256:...` after `docker rmi` proves the registry is doing the work, not local cache.

### G. Forensics
```bash
docker run -d --name f1 express-01:1.0
docker cp f1:/app/server.js ./copy.js && diff copy.js server.js   # no output = unmodified
docker diff f1                        # A/C/D — what changed since the image
docker top f1
docker events --since 10m --until 0s
docker system df -v
docker rm -f f1
```

---

## Interview answers this project should produce

- **`docker run` step by step:** CLI → daemon over the socket → daemon pulls the image if absent → creates a container from the image config + your flags → containerd prepares the snapshot and OCI bundle → runc creates namespaces/cgroups and execs your process → daemon streams logs.
- **PID 1:** the first process in the container's PID namespace. It receives SIGTERM from `docker stop`; if it doesn't handle signals or reap children, you get the 10-second timeout and SIGKILL, plus zombie children.
- **Container exits immediately:** the CMD finished or crashed, or it was daemonised in the background and PID 1 had nothing left to run. `docker logs` and the exit code tell you which.
- **`stop` vs `kill` vs `rm -f`:** graceful (SIGTERM + grace) vs immediate (SIGKILL) vs kill-and-remove.
- **Logs:** the daemon's json-file driver on the host, per container, gone on `rm`; rotating them is express-08.
- **Tag vs digest:** tag is a mutable pointer, digest is the content hash. Sign and pin digests.
- **`/var/run/docker.sock` mounted into a container:** that container can control the daemon, which means root on the host.

> （注：部分内容由豆包 AI 生成）