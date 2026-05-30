# Demo Credit: Wallet Service

Demo Credit is a mobile lending app that needs wallet functionality. Borrowers need somewhere to receive loans and send repayments. This is the MVP implementation of that wallet service.

---

## Tech Stack

| Layer           | Choice                                       |
| --------------- | -------------------------------------------- |
| Runtime         | Node.js 24 (LTS)                             |
| Language        | TypeScript 6                                 |
| Framework       | Express 5                                    |
| ORM             | Knex.js                                      |
| Database        | MySQL 8                                      |
| Validation      | Zod 4                                        |
| Auth            | JWT (access) + SHA-256 hashed refresh tokens |
| Testing         | Jest + ts-jest                               |
| Package manager | pnpm 10                                      |

---

## Architecture

```
src/
├── config/          # database, env, redis, openapi
├── controllers/     # thin HTTP handlers
├── integrations/    # third-party API clients (AdjutorClient)
├── middlewares/     # auth, validation, error handling
├── repositories/    # all DB queries, one class per entity
├── routes/v1/       # Express routers
├── services/        # business logic
├── types/           # shared TypeScript types
├── utils/           # response helpers, error classes, token utilities
└── validators/
    ├── requests/    # Zod schemas for incoming payloads
    ├── responses/   # Zod schemas for external API responses
    └── schemas/     # entity schemas (source of truth for types)
```

### Design decisions worth noting

**Repository pattern:** services never write raw queries. Each repository owns the SQL for its entity, so services can be tested by swapping in a mock repo.

**Constructor injection:** dependencies are wired once in `app.ts` and passed down. Nothing reaches for a global singleton inside business logic.

**Transaction scoping:** any operation that touches multiple rows runs inside a Knex transaction. Transfers lock both wallets with `SELECT FOR UPDATE`, in a consistent ID order to avoid deadlocks.

**Auth:** access tokens live 15 minutes and carry a `jti`. Refresh tokens are random 64-byte values; only the SHA-256 hash is stored so a DB breach doesn't leak live tokens. On logout, the JTI is written to Redis with a TTL matching the token's remaining lifetime, so even a stolen access token becomes dead immediately after logout.

**Zod as the single source of truth:** entity types are inferred from Zod schemas, not declared separately. The same schemas power runtime validation, TypeScript types, and the OpenAPI spec.

---

## E-R Diagram

![E-R Diagram](image.png)

---

## API Reference

All endpoints are prefixed `/api/v1`. Protected routes require `Authorization: Bearer <access_token>`.

Interactive docs available at `http://localhost:3000/docs` when running locally.

### Auth

| Method | Path             | Auth | Description                               |
| ------ | ---------------- | ---- | ----------------------------------------- |
| POST   | `/auth/register` | ✗    | Create account (Karma check runs here)    |
| POST   | `/auth/login`    | ✗    | Login, returns token pair                 |
| POST   | `/auth/refresh`  | ✗    | Exchange refresh token for new token pair |
| POST   | `/auth/logout`   | ✓    | Revoke refresh token                      |

#### POST `/auth/register`

```json
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "phone": "08012345678",
  "password": "Secret@123"
}
```

#### POST `/auth/login`

```json
{ "email": "john@example.com", "password": "Secret@123" }
```

### Wallets

| Method | Path                    | Auth | Description                       |
| ------ | ----------------------- | ---- | --------------------------------- |
| GET    | `/wallets/balance`      | ✓    | Get current balance               |
| GET    | `/wallets/transactions` | ✓    | Paginated transaction history     |
| POST   | `/wallets/fund`         | ✓    | Credit wallet                     |
| POST   | `/wallets/transfer`     | ✓    | Transfer to another user by email |
| POST   | `/wallets/withdraw`     | ✓    | Debit wallet                      |

#### POST `/wallets/fund`

```json
{ "amount": 5000.00 }
```

#### POST `/wallets/transfer`

```json
{
  "recipient_email": "jane@example.com",
  "amount": 1000.00,
  "description": "Rent contribution"
}
```

#### POST `/wallets/withdraw`

```json
{ "amount": 2000.00, "description": "ATM withdrawal" }
```

#### GET `/wallets/transactions`

```
?limit=20&offset=0
```

---

## Getting Started

### Prerequisites

- Node.js 24 and pnpm 10 (versions are pinned in `.tool-versions` if you use asdf)
- MySQL 8
- Redis

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment
cp .env.example .env
# Fill in DB_*, REDIS_URL and ADJUTOR_API_KEY

# 3. Create the database
mysql -u root -p -e "CREATE DATABASE democredit;"

# 4. Run migrations
pnpm migrate:latest

# 5. Start dev server
pnpm dev
```

### Running tests

```bash
pnpm test
pnpm test:coverage
```

### Creating a new migration

```bash
pnpm migrate:make <name>
# e.g. pnpm migrate:make add_kyc_status_to_users
```

---

## Security

- Passwords are hashed with bcrypt at cost factor 12
- Refresh tokens are never stored raw; only the SHA-256 hash hits the DB
- Access tokens expire in 15 minutes; logout immediately invalidates them via Redis JTI blocklist
- Karma blacklist is checked before any user record is created; a blacklisted identity never gets an account
- Wallet operations use row-level locking to prevent race conditions on concurrent requests
- HTTP security headers handled by `helmet`
