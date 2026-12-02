# IFAS Employee Management System — AWS 3-Tier Architecture

This document describes the **as-deployed** architecture in **us-east-1**, not a theoretical reference design.

| Artifact | Path |
|----------|------|
| Mermaid (README) | [`../README.md`](../README.md#architecture-diagram) |
| SVG diagram | [`architecture.svg`](architecture.svg) |

---

## 1. Summary

| Tier | What is deployed | Protocol |
|------|------------------|----------|
| **Presentation** | React + Vite SPA on Amazon S3 static website hosting, bucket `ifas-s3-bucket-testing` | **HTTP** (S3 website endpoint) |
| **Application** | Elastic Beanstalk app `ifas-app-sys`, env `Ifas-app-sys-env`, Node.js 26 / Amazon Linux 2023, Express + JWT | **HTTP** via environment URL / ALB |
| **Data** | EC2 `ifas-mongo`, MongoDB **7.0.48**, database `appdb`, collections `users` + `employees` | MongoDB wire protocol on **27017** |

**CloudFront is not shown** because it is **not deployed**. The browser loads the SPA directly from the S3 static website. Adding CloudFront later would be optional for CDN caching and HTTPS termination in front of S3.

---

## 2. Deployed resources

### Presentation tier

- **Admin browser** loads the SPA from S3.
- **Amazon S3** bucket: `ifas-s3-bucket-testing` (static website hosting).
- Frontend stack: React + Vite + Tailwind (built assets under `frontend/dist`).
- Build-time API base: `VITE_API_URL` → Elastic Beanstalk `/api` URL (HTTP).

### Application tier

- **Elastic Beanstalk application:** `ifas-app-sys`
- **Environment:** `Ifas-app-sys-env`
- **Platform:** Node.js **26** on **Amazon Linux 2023**
- **URL (HTTP):** `http://Ifas-app-sys-env.eba-3mjnyki4.us-east-1.elasticbeanstalk.com`
- **Runtime:** Express REST API, JWT auth, employee CRUD, liveness `/health`, readiness `/api/health`
- **Application Load Balancer:** Present for this environment (target health checks / process health path). Traffic: browser → ALB (**HTTP :80**) → Node on `process.env.PORT`.

### Data tier

| Property | Value |
|----------|--------|
| EC2 name | `ifas-mongo` |
| MongoDB | **7.0.48** |
| Private IP | `172.31.21.87` |
| Port | `27017` |
| Database | `appdb` |
| Collections | `users`, `employees` |
| Authentication | Enabled |
| Inbound rule | **27017** allowed only from the Elastic Beanstalk security group |

Credentials are supplied only through Elastic Beanstalk environment property **`MONGODB_URI`**. They are never hardcoded in source or diagrams.

---

## 3. Networking

- **Region:** `us-east-1`
- **VPC:** Default VPC for both the Elastic Beanstalk EC2 instance(s) and `ifas-mongo`
- Subnets are **not** labeled private/public here unless independently verified in the AWS console
- **Internet → S3:** Admin browser fetches static HTML/JS/CSS over **HTTP** from the S3 website endpoint
- **Internet → API:** Admin browser calls the EB environment URL over **HTTP** (REST + `Authorization: Bearer <JWT>`)
- **API → MongoDB:** EB instances connect to `172.31.21.87:27017` inside the VPC; Mongo SG restricts source to EB SG

### Security groups (logical)

```text
Internet
   │ HTTP :80 (static)
   ▼
S3 website (ifas-s3-bucket-testing)

Internet
   │ HTTP :80 (API)
   ▼
ALB  ──►  EB instances (SG-EB)
              │
              │ TCP 27017 (from SG-EB only)
              ▼
         ifas-mongo (SG-Mongo) @ 172.31.21.87
```

---

## 4. Authentication & configuration (names only)

### Browser → API

1. `POST /api/auth/login` with email/password  
2. API validates against `users` in MongoDB (`appdb`)  
3. API returns JWT signed with **`JWT_SECRET`** (expiry **`JWT_EXPIRES_IN`**)  
4. SPA stores token and sends `Authorization: Bearer <token>` on protected routes (`/api/employees`, `/api/auth/me`)

### Elastic Beanstalk environment properties (names)

| Name | Purpose |
|------|---------|
| `MONGODB_URI` | Connection string to `ifas-mongo` / `appdb` |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRES_IN` | Token lifetime (optional; default `24h`) |
| `CORS_ORIGIN` | Allowed SPA origin(s), e.g. S3 website origin |
| `NODE_ENV` | Typically `production` |
| `PORT` | Injected by Elastic Beanstalk — do not hardcode |

### Frontend build-time

| Name | Purpose |
|------|---------|
| `VITE_API_URL` | API base including `/api`, e.g. `http://Ifas-app-sys-env.eba-3mjnyki4.us-east-1.elasticbeanstalk.com/api` |

---

## 5. Request flows

### A. Load the UI

```text
Admin Browser
  --HTTP GET-->  S3 static website (ifas-s3-bucket-testing)
  <-- HTML/JS/CSS --
```

The SPA then calls the API **directly** (not through S3).

### B. Authenticated REST (login, list employees, etc.)

```text
Admin Browser
  --HTTP REST + JWT-->  ALB :80
       -->  Elastic Beanstalk (Express)
            -->  MongoDB on ifas-mongo:27017 / appdb
```

### C. Employee creation (end-to-end)

1. **Admin** fills the employee form in the React UI.  
2. **React** (`frontend`) sends `POST /api/employees` with `Authorization: Bearer <JWT>` to the Elastic Beanstalk URL (`VITE_API_URL`).  
3. **ALB** forwards to the Node/Express process.  
4. **Express** JWT middleware verifies the token (`JWT_SECRET`), then validation middleware checks the body.  
5. **Controller** uses **Mongoose** `Employee.create(...)`.  
6. **MongoDB** on `ifas-mongo` writes a document into **`appdb.employees`**.  
7. **API** responds `201` with the created employee JSON.  
8. **React UI** updates the table / toast from the response.

---

## 6. Why CloudFront is omitted

- This deployment serves the frontend from **S3 static website hosting only**.  
- There is **no** CloudFront distribution in front of `ifas-s3-bucket-testing`.  
- Diagrams and docs therefore show: **Browser → S3** for assets and **Browser → Elastic Beanstalk** for API.  
- CloudFront remains a valid *future* enhancement (HTTPS, caching, custom domain) but must not be drawn as if it exists today.

---

## 7. Health checks

| Path | Role |
|------|------|
| `GET /health` | Liveness for ALB / EB process health (HTTP 200 without requiring Mongo) |
| `GET /api/health` | Readiness details including database connection status |

Environment URL examples (HTTP):

- `http://Ifas-app-sys-env.eba-3mjnyki4.us-east-1.elasticbeanstalk.com/health`
- `http://Ifas-app-sys-env.eba-3mjnyki4.us-east-1.elasticbeanstalk.com/api/health`

---

## 8. Mermaid (canonical)

```mermaid
flowchart TB
  Browser["Admin Browser"]

  subgraph Tier1["Tier 1 — Presentation"]
    S3["Amazon S3 static website<br/>ifas-s3-bucket-testing<br/>React + Vite"]
  end

  subgraph VPC["Default VPC · us-east-1"]
    subgraph Tier2["Tier 2 — Application"]
      ALB["ALB · HTTP :80"]
      EB["EB ifas-app-sys / Ifas-app-sys-env<br/>Node.js 26 · AL2023<br/>Express + JWT"]
    end
    subgraph Tier3["Tier 3 — Data"]
      Mongo["EC2 ifas-mongo<br/>MongoDB 7.0.48<br/>172.31.21.87:27017<br/>appdb · users · employees"]
    end
  end

  Browser -->|"HTTP SPA"| S3
  Browser -->|"HTTP REST + JWT"| ALB
  ALB --> EB
  EB -->|"MONGODB_URI · :27017 · SG-EB only"| Mongo
```

---

## 9. Items to verify in AWS Console

These were taken from the stated deployment; confirm if anything drifted:

1. Exact ALB scheme/listeners (document currently assumes **HTTP :80** to match the EB HTTP URL).  
2. Exact security group IDs and rules for EB ↔ `ifas-mongo`.  
3. Whether EB instances and `ifas-mongo` share the same default-VPC subnet or different subnets (diagram does not claim private subnets).  
4. Whether HTTPS/ACM has been added since this doc was written (do not assume HTTPS until enabled).  
5. That `CORS_ORIGIN` matches the live S3 website origin the browser uses.
