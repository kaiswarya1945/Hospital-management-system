# CarePoint Smart Hospital Management System

CarePoint is a full-stack hospital management application with three React portals, a Spring Boot API, and MongoDB.

## Architecture

- Patient portal: `http://localhost:5173`
- Doctor portal: `http://localhost:5174`
- Admin portal: `http://localhost:5175`
- REST API: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- MongoDB: `localhost:27017`

## Local setup

```bash
npm install
cp .env.example .env
npm run dev:patient
npm run dev:doctor
npm run dev:admin
```

The frontend REST mode is enabled with `VITE_API_MODE=rest`. The default development mode can use the demo adapter.

## Backend

```bash
cd backend/carepoint-backend
./mvnw test
./mvnw spring-boot:run
```

The backend uses Java 25, Spring Boot 4.2.1, Spring Security, JWT, Bean Validation, and MongoDB.

## Docker

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f
```

The stack includes MongoDB, replica-set initialization, the Spring Boot backend, and all three frontend portals.

## Verification

```bash
npm run db:validate
npm run typecheck
npm test
npm run build
npm audit

cd backend/carepoint-backend
./mvnw clean test

cd ../..
npm run test:e2e
```

Run E2E tests while the Docker Compose stack is running.

## Development accounts

| Portal | Email | Password |
| --- | --- | --- |
| Patient | `maya.patel@example.com` | `demo1234` |
| Doctor | `elena.rossi@carepoint.example` | `demo1234` |
| Admin | `admin@carepoint.example` | `demo1234` |

These are synthetic development accounts. Do not use the placeholder JWT secret or development password in production.
