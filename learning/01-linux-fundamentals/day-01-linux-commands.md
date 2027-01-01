# Day 01 — Linux Fundamentals

**Date:** 01 January 2027  
**Topic:** Linux terminal navigation and file management

---

## 1. `pwd`

**Meaning:** Print Working Directory.

**Purpose:** Shows the current directory where the terminal is working.

**Command:**

```bash
pwd
```

**Example output:**

```text
/home/nilsagor
```

**What I learned:**

- The terminal always has a current working directory.
- `pwd` helps me identify my current location.
- It is useful before creating, moving, or deleting files.

---

## 2. `ls`

**Meaning:** List directory contents.

**Purpose:** Displays files and directories.

| Command | Explanation |
|---|---|
| `ls` | Basic file listing |
| `ls -l` | Long listing with permissions and ownership |
| `ls -a` | Include hidden files |
| `ls -la` | Long listing including hidden files |
| `ls -lh` | Long listing with human-readable file sizes |
| `ls -ln` | Long listing with numeric user/group IDs |

**Practical example:**

```bash
ls -la
```

**What I learned:**

- Hidden Linux files normally start with a dot (`.`).
- `-l` displays detailed file information.
- `-h` makes file sizes easier to read.
- `-n` displays numeric UID/GID rather than names.

**Common mistake:**

Confusing `ls -ln` with `ls -lh`.

---

## 3. `mkdir`

**Meaning:** Make Directory.

**Purpose:** Creates new directories and project folder structures.

### 3.1 Basic directory creation

**Command:**

```bash
mkdir docker-practice
```

Creates a directory named `docker-practice` in the current working directory.

**Important:** The command fails if the directory already exists or if its parent directory does not exist.

### 3.2 `mkdir -p` — Create parent directories

**Meaning:** `--parents`

**Purpose:** Creates missing parent directories automatically.

**Command:**

```bash
mkdir -p docker-practice/app/src
```

This creates the directory structure:

```text
docker-practice/
└── app/
    └── src/
```

**What I learned:**

- `-p` creates missing parent directories.
- It does not report an error if the target directory already exists.
- It is useful when preparing nested project directory structures.

### 3.3 `mkdir -v` — Verbose output

**Meaning:** `--verbose`

**Purpose:** Displays a message for each directory successfully created.

**Command:**

```bash
mkdir -v docker-practice/logs
```

**Example output:**

```text
mkdir: created directory 'docker-practice/logs'
```

**What I learned:**

- `-v` provides feedback about directory creation.
- It reports newly created directories.
- It does not report an existing directory as newly created.

### 3.4 `mkdir -m` — Set directory permissions

**Meaning:** `--mode=MODE`

**Purpose:** Sets permissions for a newly created directory.

**Command:**

```bash
mkdir -m 700 docker-practice/secrets
```

**What I learned:**

- `-m` specifies the permissions when creating a directory.
- It is useful for directories containing private or sensitive files.
- The specified mode applies to the target directory.
- When combined with `-p`, parent directories created along the way are still subject to the system's `umask`.

### 3.5 Understanding common Linux permission modes

Linux permissions use three groups:

1. **Owner:** The user who owns the file or directory.
2. **Group:** Users belonging to the assigned group.
3. **Others:** All other users.

| Permission | Numeric value | Meaning |
|---|---:|---|
| Read (`r`) | 4 | Read directory contents |
| Write (`w`) | 2 | Create, delete, or rename entries in a directory |
| Execute (`x`) | 1 | Access or traverse a directory |

**Common permission combinations:**

| Mode | Symbolic form | Explanation |
|---|---|---|
| `755` | `rwxr-xr-x` | Owner has full access; group and others can read and traverse |
| `700` | `rwx------` | Only the owner has access |
| `775` | `rwxrwxr-x` | Owner and group have full access; others can read and traverse |

**Important:** `755` is common when the system's `umask` is `022`, but it is not guaranteed to be the default on every system.

### 3.6 Combining mkdir options

**Example 1 — Create nested directories:**

```bash
mkdir -p docker-practice/backend/app/src
```

**Example 2 — Create multiple directories with verbose output:**

```bash
mkdir -pv docker-practice/backend/{config,logs,tests}
```

**Example 3 — Create a private directory:**

```bash
mkdir -m 700 docker-practice/backend/secrets
```

### 3.7 Verify directory permissions

**Commands:**

```bash
ls -ld docker-practice/backend/secrets
stat -c '%a %n' docker-practice/backend/secrets
```

**Example output:**

```text
700 docker-practice/backend/secrets
```

To check the current system umask:

```bash
umask
```

**What I learned:**

- `ls -ld` displays information about the directory itself.
- `stat` can show the exact numeric permission mode.
- `umask` controls which permissions are removed from default creation permissions.

### 3.8 Difference between mkdir options

| Option | Purpose | Example |
|---|---|---|
| `-p` | Create missing parent directories | `mkdir -p app/src` |
| `-v` | Display directory creation messages | `mkdir -v logs` |
| `-m` | Set permissions during creation | `mkdir -m 700 secrets` |

**My understanding:**

- `-p` controls parent-directory creation.
- `-v` controls command output.
- `-m` controls the permissions of the newly created target directory.

---

## 4. Practical exercises

### Exercise 1 — Create a project structure

Create the following structure using `mkdir`:

```text
docker-practice/
└── backend/
    ├── app/
    ├── tests/
    ├── logs/
    └── secrets/
```

Requirements:

- Use `-p` to create parent directories.
- Use `-v` to observe directory creation.
- Set `secrets` permission to `700`.
- Verify the permissions using `stat`.

### Exercise 2 — Test your understanding

1. What is the difference between `mkdir` and `mkdir -p`?
2. What does the `-v` option do?
3. What does the `-m` option control?
4. Why is permission `700` useful for a private directory?
5. What is the difference between `755` and `700`?

---

## 5. Day 01 learning summary

| Command | Main purpose | Learning priority |
|---|---|---|
| `pwd` | Show current directory | Must remember |
| `ls` | List directory contents | Must remember |
| `mkdir` | Create directories | Must remember |
| `mkdir -p` | Create nested directories | Must remember |
| `mkdir -v` | Show creation messages | Understand |
| `mkdir -m` | Set directory permissions | Understand |
| `stat` | Inspect file/directory metadata | Understand |
| `umask` | Check default permission mask | Understand |

**Next topic:** `cd`, `touch`, `cp`, `mv`, and `rm` — navigating directories and managing files.