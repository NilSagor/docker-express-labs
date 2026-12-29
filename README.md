🐳 Docker & Express.js Labs

A hands-on, progressive learning repository documenting containerization workflows, multi-stage builds, networking, and persistent storage using Node.js (Express) and Docker.

📚 Lab Modules Index


|Module|	Directory|	Core Concepts Covered|	Status|
|...|...|...|...|...|
|Lab 01|	express-01-docker|	Basic Dockerfile, image building, port mapping (-p), container lifecycle|	✅ Completed|
|Lab 02|	express-02-docker	Layer caching optimization, non-root users (whoami), .dockerignore, naive vs. optimized builds|	✅ Completed|
|Lab 03|express-03-docker	Docker Compose, named volumes, bind mounts, healthchecks, resource limits|	✅ Completed|

📚 Lab Modules IndexExport to Sheets

📂 Repository Structure

text
docker-express-labs/          # Local root: express_doc/
├── README.md                 # Repository overview & lab index
├── .gitignore                # Excludes node_modules, .env, and local volume data
├── express-01-docker/        # Lab 01: Containerizing a basic Express server
├── express-02-docker/        # Lab 02: Dockerfile optimization & security best practices
└── express-03-docker/        # Lab 03: Multi-container orchestration & persistent storage
Use code with caution.

🚀 Quick Start

To run any lab locally:
1. Navigate into the specific lab directory:bash
cd express-03-docker
Use code with caution.
2. Build and run (for standalone Dockerfile labs):bash
docker build -t express-lab .
docker run -p 8080:8080 express-lab
Use code with caution.
3. Or run via Docker Compose (for Lab 03+):bash
docker compose up --build
Use code with caution.
4. Clean up containers and volumes when finished:bash
docker compose down -v
Use code with caution.

🛠️ Tech Stack

• Runtime: Node.js & Express.js
• Containerization: Docker Engine & Docker Compose