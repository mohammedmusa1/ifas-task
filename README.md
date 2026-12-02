# Employee Management System

A production-ready **3-tier Employee Management System** built for an AWS architecture interview assignment.

| Tier | Role | Stack | Deployed AWS target (us-east-1) |
|------|------|-------|----------------------------------|
| **1** | Presentation | React · Vite · Tailwind CSS | Amazon S3 static website (`ifas-s3-bucket-testing`) — **no CloudFront** |
| **2** | Application | Node.js 26 · Express · JWT | Elastic Beanstalk `ifas-app-sys` / `Ifas-app-sys-env` (+ ALB) |
| **3** | Data | MongoDB 7 · Mongoose | EC2 `ifas-mongo` (`172.31.21.87:27017`, database `appdb`) |

> This repository contains **application source code only**. It does not create AWS resources or include Terraform, Docker, Kubernetes, Jenkins, or CI/CD pipelines.  
> Detailed architecture: [`docs/architecture.md`](docs/architecture.md) · diagram: [`docs/architecture.svg`](docs/architecture.svg)

---

## Architecture diagram

Deployed topology (actual resources). Endpoints use **HTTP** as currently configured. CloudFront is **not** deployed.

```mermaid
flowchart TB
  Browser["Admin Browser"]

  subgraph Tier1["Tier 1 — Presentation"]
    S3["Amazon S3 static website<br/>ifas-s3-bucket-testing<br/>React + Vite build"]
  end

  subgraph VPC["Default VPC · us-east-1"]
    subgraph Tier2["Tier 2 — Application"]
      ALB["Application Load Balancer<br/>HTTP :80"]
      EB["Elastic Beanstalk<br/>ifas-app-sys / Ifas-app-sys-env<br/>Node.js 26 · Amazon Linux 2023<br/>Express REST + JWT"]
    end

    subgraph Tier3["Tier 3 — Data"]
      Mongo["EC2 ifas-mongo<br/>MongoDB 7.0.48<br/>172.31.21.87:27017<br/>DB: appdb<br/>collections: users, employees"]
    end
  end

  Browser -->|"HTTP — load SPA"| S3
  Browser -->|"HTTP REST + Bearer JWT<br/>/api/auth · /api/employees · /api/health"| ALB
  ALB -->|"forward to Node process.env.PORT"| EB
  EB -->|"MONGODB_URI → :27017<br/>SG: EB only"| Mongo
```

### Networking & security model

```mermaid
flowchart LR
  Browser["Admin Browser"]
  S3["S3 website<br/>ifas-s3-bucket-testing"]
  ALB["ALB :80"]
  EB["EB instances<br/>SG-EB"]
  Mongo["ifas-mongo<br/>SG-Mongo<br/>172.31.21.87:27017"]

  Browser -->|"HTTP static assets"| S3
  Browser -->|"HTTP API + JWT"| ALB
  ALB --> EB
  EB -->|"27017 from SG-EB only"| Mongo
```

**Security groups (deployed intent):**

1. **ALB / EB public entry** — allow inbound **HTTP :80** from the internet to the environment URL  
2. **Elastic Beanstalk instance SG (`SG-EB`)** — allow application traffic from the load balancer  
3. **MongoDB SG (`SG-Mongo` on `ifas-mongo`)** — allow inbound **27017** **only** from the Elastic Beanstalk security group (not public)

**Environment variable names (values never committed):** `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `NODE_ENV`, `PORT` (injected by EB), `VITE_API_URL` (frontend build-time)

---

## Features

### Frontend
- Professional admin login
- Modern SaaS dashboard with statistics cards
- Employee CRUD (create, view, edit, delete)
- Search by name, email, ID, designation
- Filter by department
- Responsive sidebar navigation
- Loading states + success/error toasts

### Backend
- REST API with JWT authentication
- bcrypt password hashing
- Mongoose models + input validation
- Centralized error handling + CORS
- Health check endpoint for load balancers
- Environment-based configuration (Elastic Beanstalk ready)

### Employee fields
`Employee ID` · `Full Name` · `Email` · `Phone` · `Department` · `Designation` · `Joining Date` · `Salary` · `Status`

---

## Project structure

```text
ifas-task/
├── docs/
│   ├── architecture.md       # As-deployed 3-tier architecture
│   └── architecture.svg      # AWS architecture diagram
├── frontend/                 # React SPA (Vite)
│   ├── src/
│   │   ├── api/              # Axios client + API helpers
│   │   ├── components/       # Layout, UI, employee table
│   │   ├── context/          # Auth + toast providers
│   │   ├── pages/            # Login, Dashboard, Employees, Form
│   │   └── utils/
│   ├── .env.example
│   └── package.json
├── backend/                  # Express REST API
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── controllers/
│   │   ├── middleware/       # JWT, validation, errors
│   │   ├── models/           # User, Employee
│   │   └── routes/
│   ├── scripts/seed.js       # Admin + sample data
│   ├── Procfile              # Elastic Beanstalk process
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Quick start (local)

### Prerequisites
- Node.js **18+** and npm  
- MongoDB (local) **or** MongoDB Atlas connection string  

### 1. Backend

```bash
cd backend
cp .env.example .env
# Set MONGODB_URI and JWT_SECRET in .env
npm install
npm run seed
npm run dev
```

API runs at **http://localhost:8080**

**Demo admin (after seed):**

| Field | Value |
|-------|-------|
| Email | `admin@ems.com` |
| Password | `Admin@123` |

### 2. Frontend

```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:8080/api
npm install
npm run dev
```

App runs at **http://localhost:5173**

### Production build (frontend → S3)

```bash
cd frontend
npm run build
# Upload the contents of frontend/dist to S3
```

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Defaults to `8080` (EB injects `PORT`) |
| `NODE_ENV` | No | `development` / `production` |
| `MONGODB_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** | Secret used to sign JWTs |
| `JWT_EXPIRES_IN` | No | Default `24h` |
| `CORS_ORIGIN` | No | Frontend origin(s), comma-separated |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | **Yes** | Backend base URL, e.g. `http://localhost:8080/api` |

Never commit real `.env` files or database credentials.

---

## API reference

Base URL (local): `http://localhost:8080/api`

Protected routes require:

```http
Authorization: Bearer <JWT>
```

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/login` | Public | Admin login → JWT |
| `GET` | `/api/auth/me` | JWT | Current user |
| `GET` | `/api/employees` | JWT | List + stats (`search`, `department`, `status` query params) |
| `GET` | `/api/employees/:id` | JWT | Get one employee |
| `POST` | `/api/employees` | JWT | Create employee |
| `PUT` | `/api/employees/:id` | JWT | Update employee |
| `DELETE` | `/api/employees/:id` | JWT | Delete employee |
| `GET` | `/api/health` | Public | Health check (ALB / EB) |

### Login example

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@ems.com\",\"password\":\"Admin@123\"}"
```

### Create employee example

```json
{
  "employeeId": "EMP007",
  "fullName": "Jane Doe",
  "email": "jane@company.com",
  "phone": "+91 98765 43210",
  "department": "Engineering",
  "designation": "Software Engineer",
  "joiningDate": "2024-01-15",
  "salary": 900000,
  "status": "Active"
}
```

---

## MongoDB connectivity

### Option A — MongoDB Atlas (recommended)
1. Create a free Atlas cluster  
2. Create a database user  
3. Restrict Network Access (your IP for local; EB egress / NAT IPs for AWS)  
4. Use:

```text
mongodb+srv://<user>:<password>@<cluster>.mongodb.net/employee_management?retryWrites=true&w=majority
```

5. Store as `MONGODB_URI` in local `.env` or Elastic Beanstalk environment properties  

### Option B — MongoDB on EC2 (this deployment)

| Item | Value |
|------|--------|
| Instance name | `ifas-mongo` |
| Engine | MongoDB **7.0.48** |
| Private IP | `172.31.21.87` |
| Port | `27017` |
| Database | `appdb` |
| Collections | `users`, `employees` |
| Network | Default VPC, **us-east-1** |
| Auth | Enabled (credentials via `MONGODB_URI` only) |
| Inbound | **27017** from Elastic Beanstalk SG only |

Connection pattern (placeholder — never commit real passwords):

```text
mongodb://<username>:<password>@172.31.21.87:27017/appdb?authSource=admin
```

The database must **not** be publicly reachable.

---

## AWS deployment preparation

These steps are for interview documentation / manual deployment. This repo does **not** automate them. See [`docs/architecture.md`](docs/architecture.md) for the as-deployed diagram.

### Backend → Elastic Beanstalk
1. Deploy the `backend/` app (`package.json` start script + `Procfile`: `web: node server.js`)  
2. Port binding uses `process.env.PORT` (fallback `8080`), host `0.0.0.0`  
3. Configure environment properties: `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV=production`  
4. Application: `ifas-app-sys` · Environment: `Ifas-app-sys-env` · Platform: Node.js 26 on Amazon Linux 2023  
5. Environment URL (HTTP): `http://Ifas-app-sys-env.eba-3mjnyki4.us-east-1.elasticbeanstalk.com`  
6. Health check path: `/health` (also `/api/health` for readiness details)

### Frontend → Amazon S3 static website (no CloudFront)
1. Set `VITE_API_URL` to the EB HTTP API base, e.g. `http://Ifas-app-sys-env.eba-3mjnyki4.us-east-1.elasticbeanstalk.com/api`  
2. Run `npm run build` and upload `frontend/dist` to bucket **`ifas-s3-bucket-testing`**  
3. Enable S3 static website hosting  
4. Set backend `CORS_ORIGIN` to the S3 website origin (exact browser origin; no wildcard with credentials)  
5. **CloudFront is not used** in this deployment (optional future hardening for HTTPS/CDN)

---

## Scripts

| Location | Command | Purpose |
|----------|---------|---------|
| `backend` | `npm run dev` | API with file watch |
| `backend` | `npm start` | Production start |
| `backend` | `npm run seed` | Seed admin + sample employees |
| `frontend` | `npm run dev` | Vite development server |
| `frontend` | `npm run build` | Production static build |
| `frontend` | `npm run preview` | Preview production build |

---

## License

MIT
