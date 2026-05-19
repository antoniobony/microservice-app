# ▲ MicroStore — Microservices Web Application

A production-ready microservices architecture with React frontend, Node.js/Express backends, API Gateway, PostgreSQL, and MySQL.

## Architecture

```
┌─ React Frontend (Port 8080)
│   └─ Communicates via API Gateway
│
├─ API Gateway (Port 3000)
│   ├─ Rate limiting & JWT authentication
│   ├─ /api/users/*    → User Service
│   └─ /api/products/* → Product Service
│
├─ User Service (Port 3001)
│   ├─ Auth (register, login, JWT)
│   ├─ User CRUD & profile management
│   └─ PostgreSQL Database (Port 5432)
│
└─ Product Service (Port 3002)
    ├─ Product catalog & categories
    ├─ Inventory / stock management
    └─ MySQL Database (Port 3306)
```

## Quick Start (Docker — Recommended)

### Prerequisites
- Docker Desktop installed and running

### Run Everything
```bash
# Clone / navigate to the project
cd microservices-app

# Start all services
docker-compose up --build

# (Detached mode)
docker-compose up --build -d
```

| Service          | URL                        |
|------------------|----------------------------|
| Frontend         | http://localhost:8080       |
| API Gateway      | http://localhost:3000       |
| User Service     | http://localhost:3001       |
| Product Service  | http://localhost:3002       |
| PostgreSQL       | localhost:5432              |
| MySQL            | localhost:3306              |

### Stop Everything
```bash
docker-compose down         # Keep data volumes
docker-compose down -v      # Remove data volumes (fresh start)
```

---

## Manual Setup (Development)

### Prerequisites
- Node.js 18+
- PostgreSQL 15 running on port 5432
- MySQL 8.0 running on port 3306

### 1. Setup Databases

**PostgreSQL:**
```bash
psql -U postgres -c "CREATE DATABASE users_db;"
psql -U postgres -d users_db -f user-service/init.sql
```

**MySQL:**
```bash
mysql -u root -p < product-service/init.sql
```

### 2. Install Dependencies
```bash
npm install               # Root (concurrently)
cd api-gateway && npm install
cd ../user-service && npm install
cd ../product-service && npm install
cd ../frontend && npm install
```

### 3. Configure Environment

**user-service/.env:**
```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres123
DB_NAME=users_db
JWT_SECRET=super_secret_jwt_key_2024
```

**product-service/.env:**
```env
PORT=3002
DB_HOST=localhost
DB_PORT=3306
DB_USER=mysql_user
DB_PASSWORD=mysql123
DB_NAME=products_db
JWT_SECRET=super_secret_jwt_key_2024
```

**api-gateway/.env:**
```env
PORT=3000
USER_SERVICE_URL=http://localhost:3001
PRODUCT_SERVICE_URL=http://localhost:3002
JWT_SECRET=super_secret_jwt_key_2024
```

### 4. Start Services (4 separate terminals)
```bash
# Terminal 1 — User Service
cd user-service && npm start

# Terminal 2 — Product Service
cd product-service && npm start

# Terminal 3 — API Gateway
cd api-gateway && npm start

# Terminal 4 — Frontend
cd frontend && npm start
```

---

## Demo Accounts

| Email                   | Password  | Role  |
|-------------------------|-----------|-------|
| admin@example.com       | Admin123! | Admin |
| jane@example.com        | Admin123! | User  |
| john@example.com        | Admin123! | User  |

---

## API Reference

### Auth (via Gateway → User Service)
| Method | Endpoint               | Auth   | Description         |
|--------|------------------------|--------|---------------------|
| POST   | /api/users/register    | Public | Register user       |
| POST   | /api/users/login       | Public | Login → JWT token   |
| GET    | /api/users/profile     | JWT    | Get own profile     |
| PUT    | /api/users/profile     | JWT    | Update profile      |
| GET    | /api/users             | Admin  | List all users      |

### Products (via Gateway → Product Service)
| Method | Endpoint                        | Auth   | Description        |
|--------|---------------------------------|--------|--------------------|
| GET    | /api/products                   | Public | List (filterable)  |
| GET    | /api/products/:id               | Public | Get single product |
| POST   | /api/products                   | Admin  | Create product     |
| PUT    | /api/products/:id               | Admin  | Update product     |
| DELETE | /api/products/:id               | Admin  | Discontinue        |
| GET    | /api/products/meta/categories   | Public | List categories    |
| PATCH  | /api/products/:id/stock         | JWT    | Update stock       |

### Query Parameters for GET /api/products
- `search` — Full text search
- `category` — Filter by category slug
- `minPrice`, `maxPrice` — Price range filter
- `sort` — Sort field: `price`, `name`, `created_at`
- `order` — `ASC` or `DESC`
- `page`, `limit` — Pagination

---

## Project Structure

```
microservices-app/
├── docker-compose.yml
├── package.json
│
├── api-gateway/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       └── index.js          # Rate limiting, auth, proxying
│
├── user-service/
│   ├── Dockerfile
│   ├── init.sql              # PostgreSQL schema + seed
│   ├── package.json
│   └── src/
│       ├── index.js
│       ├── config/database.js
│       ├── middleware/auth.js
│       └── routes/users.js
│
├── product-service/
│   ├── Dockerfile
│   ├── init.sql              # MySQL schema + seed
│   ├── package.json
│   └── src/
│       ├── index.js
│       ├── config/database.js
│       ├── middleware/auth.js
│       └── routes/products.js
│
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    └── src/
        ├── App.js
        ├── index.js
        ├── index.css
        ├── context/AuthContext.js
        ├── services/api.js
        ├── components/Navbar.js
        └── pages/
            ├── ProductsPage.js
            ├── LoginPage.js
            ├── RegisterPage.js
            ├── ProfilePage.js
            ├── AdminPage.js
            └── StatusPage.js
```

## Key Design Decisions

- **Database-per-service**: User service uses PostgreSQL (relational, good for auth/users); Product service uses MySQL (wide enterprise support, good for catalog data)
- **JWT across services**: The same JWT_SECRET is shared so each service can verify tokens independently without inter-service calls
- **API Gateway as single entry point**: All client traffic goes through port 3000; the gateway handles rate limiting, auth enforcement, and request routing
- **Health endpoints**: Each service exposes `/health` for monitoring and orchestration readiness checks
- **Graceful DB connection retry**: Both services retry DB connections on startup to handle Docker startup ordering
