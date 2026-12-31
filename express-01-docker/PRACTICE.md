# express-01-docker — the loop

One day. Eight stages, in this order. Do not reorder them.

**Rules (non-negotiable)**
- Type every command. Never paste, not even one flag.
- 15-minute rule: stuck longer than that → open `ANSWER-KEY.md`, read *only* that one phase, close it.
- Never advance past a failed gate. Read the error out loud first.
- Every gap gets a line in the log at the bottom. Fixing without recording means you'll hit it again in Stage 7.

---

## Stage 0 — Preconditions (5 min)

- Docker Desktop running: `docker version` shows a Client **and** a Server section.
- Node 22+ on the host. Ports 3000 and 8080 free (`lsof -i :3000 -i :8080` empty).
- `mkdir express-01-docker && cd express-01-docker && git init`

Gate: `docker info` succeeds and names an endpoint.

---

## Stage 1 — Skim (5 min, no typing, no commands)

The project has seven phases. Learn only their *shape*:

1. Prove the tools work.
2. Build the app on the host and hit it with curl.
3. Put it in an image.
4. Run the image, publish a port.
5. Get inside and inspect it.
6. Stop it, delete it, delete the image.
7. Send the image to a registry and run it back down.

Gate: you can name all seven from memory, in order, without looking.

---

## Stage 2 — Spec (5 min, write it yourself)

Fill this in your own words. This becomes your only reference for Stage 3 and Stage 7.

```
End state:      an image named ____________ that runs as uid ____ and is under ___ MB
App:            routes ______ and ______ , listening on port ____
Image:          base ______ ; .dockerignore excludes ______
Run:            --name ______ -p ______:______
Proof:          three commands that show it works:
                  1. ______________
                  2. ______________
                  3. ______________
Registry:       pushed as ____________ , then run back by ______ (tag or digest?)
```

Gate: six lines, written by you, no doc open.

---

## Stage 3 — Build from the spec (60–90 min)

Phase by phase. For each phase: read one line of your spec, then type the commands from memory.

- After every state-changing command, read the output and say in one sentence what it means.
- First run of `verify.sh` is allowed to fail — that's information, not failure.

Gate: `./verify.sh` passes at least once.

---

## Stage 4 — The gates, phase by phase

| Phase | Proof you're done | If it isn't |
|---|---|---|
| 1 tools | Client + Server, and `docker context ls` shows desktop-linux | daemon isn't up — start Docker Desktop |
| 2 app | `curl localhost:3000/` and `/health` both return JSON | app isn't listening, or wrong port |
| 3 image | `docker image ls` shows `express-01:1.0`; `docker history` shows your layers in build order | `.dockerignore` missing → node_modules in the image |
| 4 run | `docker port express-01` → `3000/tcp -> 0.0.0.0:8080`; hostname in the JSON equals the first 12 chars of the container ID | port already taken |
| 5 inspect | `docker inspect -f '{{.State.Status}}'` → `running`; `docker stats --no-stream` shows near-zero CPU at idle | container is crash-looping — check `docker logs` |
| 6 stop/rm | `docker stop` takes ~0s if you handle SIGTERM, ~10s if you don't; after `rm`, `docker ps -a` is empty | graceful stop not wired (Stage 6, drill B) |
| 7 registry | `docker inspect -f '{{index .RepoDigests 0}}'` prints `repo@sha256:...` | push needs auth: `docker login <registry>` |

---

## Stage 5 — Diff (20 min)

Now open `ANSWER-KEY.md` completely.

- Walk it phase by phase against what you actually typed. Every difference → a gap entry.
- Two questions to answer in writing: *what did the key do that I didn't?* and *what did I do that the key doesn't, and was it wrong?*

Gate: the gap log has at least 5 rows.

---

## Stage 6 — Break drills (45 min)

Seven drills, all in `ANSWER-KEY.md` §Drills. For each: **predict the outcome first, then run it, then write one line** in the log.

A. Decompose `docker run` into `create` + `start`.
B. PID 1 and SIGTERM vs SIGKILL.
C. Exit codes and restart policy.
D. Port publishing scope (`0.0.0.0` vs `127.0.0.1`) and `EXPOSE` vs `-p`.
E. The state machine: created → running → paused → exited → removed.
F. Digest round trip — pull by `@sha256`, not by tag.
G. Forensics: `cp`, `diff`, `top`, `events`, `system df`.

Gate: you predicted correctly on at least 5 of 7.

---

## Stage 7 — Cold rebuild (48 hours later — 2 Jan — budget 15 min)

```bash
docker system prune -a -f
```

Delete the repo. Keep `PRACTICE.md`, `ANSWER-KEY.md`, `verify.sh` outside it. Rebuild from your Stage 2 spec only.

Record three numbers: **elapsed time, number of peeks, number of failed commands.**

Gate: under 15 minutes, zero peeks.

---

## Stage 8 — Explain (5 min)

Record 3 minutes, no notes, then listen back. Cover:

1. What happens between `docker run` and your process starting?
2. What is PID 1 in your container, and why does it decide how `docker stop` behaves?
3. Why does a container exit immediately sometimes?
4. `EXPOSE` vs `-p`.
5. `docker stop` vs `kill` vs `rm -f`.
6. Where do logs live, and what survives `rm`?
7. Image vs container.
8. What does a restart policy do, and when is it suppressed?
9. Tag vs digest.
10. What does mounting `/var/run/docker.sock` into a container grant?

Gate: 8 of 10 without notes. The two you miss become tomorrow's Anki cards.

---

## Gap log

| date | phase | symptom | command that fixed it | rule I now know |
|---|---|---|---|---|
| | | | | |

---

## Gate to move on to 02

- [ ] Cold rebuild under 15 min, zero peeks
- [ ] 8/10 interview questions cold
- [ ] ≥5 gap entries
- [ ] `./verify.sh` passes from a clean state
- [ ] Explain recording exists and you've listened to it

One day. The urge to gold-plate project one for a week is the trap — the lifecycle material above is 90% of what 01 can teach you.

> （注：部分内容由豆包 AI 生成）