# Employee Management System

A production-ready **3-tier Employee Management System** built for an AWS architecture interview assignment.

| Tier | Role | Stack | AWS target |
|------|------|-------|------------|
| **1** | Presentation | React · Vite · Tailwind CSS | Amazon S3 + CloudFront |
| **2** | Application | Node.js · Express · JWT | Elastic Beanstalk + ALB |
| **3** | Data | MongoDB · Mongoose | MongoDB Atlas / private EC2 |

> This repository contains **application source code only**. It does not create AWS resources or include Terraform, Docker, Kubernetes, Jenkins, or CI/CD pipelines.

---

## Architecture diagram

```mermaid
flowchart TB
  subgraph Users["Users"]
    Browser["Admin Browser"]
  end

  subgraph Tier1["Tier 1 — Presentation Layer"]
    CF["Amazon CloudFront"]
    S3["Amazon S3<br/>React Static Build"]
  end

  subgraph Tier2["Tier 2 — Application Layer"]
    ALB["Application Load Balancer<br/>(Public Subnet)"]
    EB["Elastic Beanstalk<br/>Node.js / Express API<br/>(Private Subnet)"]
  end

  subgraph Tier3["Tier 3 — Data Layer"]
    DB["MongoDB Atlas<br/>or MongoDB on Private EC2"]
  end

  Browser -->|"HTTPS"| CF
  CF --> S3
  Browser -->|"REST API / JWT"| ALB
  ALB --> EB
  EB -->|"MONGODB_URI (TLS)"| DB
```

### Networking & security model

```mermaid
flowchart LR
  subgraph Public["Public Subnets"]
    ALB2["ALB"]
    FE["S3 / CloudFront"]
  end

  subgraph Private["Private Subnets"]
    API["Elastic Beanstalk<br/>Backend Instances"]
    MG["MongoDB<br/>(if self-hosted)"]
  end

  FE -.->|"Static assets"| Browser2["Users"]
  Browser2 -->|"443"| ALB2
  ALB2 -->|"Node port"| API
  API -->|"27017 / Atlas TLS"| MG
  API -->|"Outbound TLS"| Atlas["MongoDB Atlas"]
```

**Security groups (intended):**

1. ALB SG — allow `443/80` from the internet  
2. Backend SG — allow app port only from ALB SG  
3. MongoDB SG — allow `27017` only from Backend SG (or Atlas IP allowlist / Private Endpoint)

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

### Option B — MongoDB on private EC2
- Place the instance in a **private subnet**  
- Allow inbound `27017` **only** from the backend security group  
- Connection example: `mongodb://user:pass@<private-ip>:27017/employee_management?authSource=admin`  

The database must **not** be publicly reachable.

---

## AWS deployment preparation

These steps are for interview documentation / manual deployment. This repo does **not** automate them.

### Backend → Elastic Beanstalk
1. Deploy the `backend/` app (`package.json` start script + `Procfile`: `web: node server.js`)  
2. Port binding uses `process.env.PORT || 8080`  
3. Configure environment properties: `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV=production`  
4. Place instances in **private subnets** behind an **Application Load Balancer**  
5. Enable Auto Scaling  
6. Health check path: `/api/health`  

### Frontend → S3 + CloudFront
1. Set `VITE_API_URL` to your HTTPS API URL  
2. Run `npm run build` and upload `frontend/dist` to S3  
3. Serve via CloudFront  
4. SPA routing: CloudFront custom errors `403`/`404` → `/index.html` (HTTP 200)  
5. Set backend `CORS_ORIGIN` to the CloudFront domain  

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
