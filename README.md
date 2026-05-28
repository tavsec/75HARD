# 75HARD Tracker

A multi-user web application for tracking the 75HARD challenge. Logs 6 daily required tasks, bonus habits, journal notes, and a progress photo for 75 consecutive days.

**Stack:** React + Express.js + SQLite · Deployed as a single Docker container on Kubernetes.

---

## Quick Start — Local Development

Prerequisites: Docker, Docker Compose v2.

```bash
git clone https://github.com/OWNER/75hard.git
cd 75hard
docker compose up
```

- **Frontend (Vite HMR):** http://localhost:5173
- **Backend API:** http://localhost:3000

The backend serves the compiled frontend in production mode; in local dev the Vite dev server proxies API calls to the backend.

Data (SQLite database + photos) is persisted in `./data/` on your host machine.

> **Security:** The default `JWT_SECRET=dev-secret-change-in-prod` in `docker-compose.yml` is intentionally weak. Never use it in production.

---

## Building the Docker Image Manually

```bash
# Build
docker build -t ghcr.io/OWNER/75hard:local .

# Run
docker run --rm \
  -e JWT_SECRET="$(openssl rand -hex 32)" \
  -e DATA_DIR=/data \
  -v "$(pwd)/data:/data" \
  -p 3000:3000 \
  ghcr.io/OWNER/75hard:local
```

The app is available at http://localhost:3000.

---

## CI/CD — GitHub Actions

On every push to `main` or a `v*` tag, the workflow at `.github/workflows/docker.yml` automatically:

1. Builds the multi-stage Docker image.
2. Pushes it to GitHub Container Registry (GHCR) at `ghcr.io/OWNER/75hard`.

Tags produced:
| Event | Tags |
|---|---|
| Push to `main` | `latest`, `main`, `<sha>` |
| Push tag `v1.2.3` | `v1.2.3`, `<sha>` |

No secrets need to be configured — `GITHUB_TOKEN` is used automatically.

---

## Deploying to Kubernetes

### Prerequisites

- A Kubernetes cluster with:
  - An nginx ingress controller
  - cert-manager with a `ClusterIssuer` named `letsencrypt-prod`
  - A default StorageClass (or set `storageClassName` in `k8s/pvc.yaml`)
- `kubectl` configured to target the cluster
- The Docker image pushed to GHCR (via CI or manually)

### Step 1: Create a namespace (optional but recommended)

```bash
kubectl create namespace 75hard
kubectl config set-context --current --namespace=75hard
```

### Step 2: Create the Secret

```bash
cp k8s/secret.yaml.template k8s/secret.yaml

# Generate a strong secret and paste it into secret.yaml
openssl rand -hex 32
# Edit k8s/secret.yaml and replace REPLACE_WITH_STRONG_SECRET

kubectl apply -f k8s/secret.yaml

# Delete the filled-in file immediately — never commit it
rm k8s/secret.yaml
```

### Step 3: Update the image and domain placeholders

In `k8s/deployment.yaml`, replace `OWNER` with your GitHub username or organisation:

```bash
sed -i 's|ghcr.io/OWNER/75hard|ghcr.io/your-username/75hard|g' k8s/deployment.yaml
```

In `k8s/ingress.yaml`, replace `75hard.example.com` with your actual domain:

```bash
sed -i 's|75hard.example.com|tracker.yourdomain.com|g' k8s/ingress.yaml
```

### Step 4: Apply all manifests

```bash
kubectl apply -k k8s/
```

This applies `pvc.yaml`, `deployment.yaml`, `service.yaml`, and `ingress.yaml` in one command.

### Step 5: Verify the deployment

```bash
# Watch rollout
kubectl rollout status deployment/75hard

# Check pod logs
kubectl logs deployment/75hard -f

# Check ingress (cert-manager should provision TLS automatically)
kubectl get ingress 75hard
```

Once the pod is `Running` and the TLS certificate is issued, the app is available at your domain over HTTPS.

---

## Rolling Updates

After a new image is pushed to GHCR (by CI on push to `main`), update the running deployment:

```bash
# Replace <SHA> with the 7-char commit SHA shown in the GitHub Actions run
kubectl set image deployment/75hard app=ghcr.io/OWNER/75hard:<SHA>

# Watch the rollout
kubectl rollout status deployment/75hard
```

To roll back to the previous version:

```bash
kubectl rollout undo deployment/75hard
```

---

## Environment Variables Reference

| Variable | Required | Default | Description |
|---|---|---|---|
| `JWT_SECRET` | Yes | — | Secret key for signing JWT access tokens. Use `openssl rand -hex 32` to generate. |
| `DATA_DIR` | No | `/data` | Directory for SQLite database (`app.db`) and uploaded photos. Mount a PVC here in production. |
| `PORT` | No | `3000` | Port the Express server listens on. |
| `NODE_ENV` | No | `production` | Set to `production` in Docker/k8s. Affects Express error verbosity. |

---

## Project Structure

```
75hard/
├── backend/            Express.js API + static file server
│   ├── src/
│   │   ├── db/         Schema DDL and better-sqlite3 singleton
│   │   ├── routes/     REST route handlers
│   │   ├── middleware/ JWT auth, Multer upload, error handler
│   │   └── index.js    App entry point
│   └── package.json
├── frontend/           React SPA (Vite)
│   ├── src/
│   │   ├── screens/    Page-level components
│   │   ├── components/ Shared UI atoms
│   │   ├── api/        Fetch wrappers
│   │   ├── hooks/      Custom React hooks
│   │   └── context/    Auth and Attempt context providers
│   └── package.json
├── k8s/                Kubernetes manifests
├── .github/workflows/  GitHub Actions CI/CD
├── Dockerfile          Multi-stage build
├── .dockerignore
└── docker-compose.yml  Local dev
```
