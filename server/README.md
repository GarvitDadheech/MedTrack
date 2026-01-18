# MedTrack Server

Backend server for MedTrack Lite - Personal Medication Reminder App

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Authentication**: Google OAuth 2.0 + JWT
- **Validation**: Zod
- **Logging**: Winston
- **Containerization**: Docker

## Architecture

The server follows MVC (Model-View-Controller) architecture:

```
src/
├── api/
│   ├── controllers/    # Request handlers
│   ├── routes/         # API route definitions
│   └── services/       # Business logic (class-based)
├── config/             # Configuration files
├── constants/           # Application constants
├── jobs/               # Scheduled jobs (cron)
├── middleware/         # Express middleware
├── models/             # Database models and schema
└── utils/              # Utility functions
```

## Quick Start with Docker

### Prerequisites

- Docker and Docker Compose installed

### Single Command Setup

1. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and fill in:
   - `JWT_SECRET`: A random string (minimum 32 characters)
   - `GOOGLE_CLIENT_ID`: Your Google OAuth Client ID

2. **Start everything (Database + Server):**
   ```bash
   docker-compose up
   ```

   This single command will:
   - Start PostgreSQL container
   - Automatically initialize database schema from `schema.sql`
   - Build and start the server container
   - Server will be available at `http://localhost:3000`

3. **Run in detached mode (background):**
   ```bash
   docker-compose up -d
   ```

4. **Stop everything:**
   ```bash
   docker-compose down
   ```

5. **View logs:**
   ```bash
   docker-compose logs -f
   ```

6. **Rebuild after code changes:**
   ```bash
   docker-compose up --build
   ```

## Local Development (Without Docker)

### Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (running locally or in Docker)

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and configure:
   - `JWT_SECRET`: A random string (minimum 32 characters)
   - `GOOGLE_CLIENT_ID`: Your Google OAuth Client ID
   - Database connection settings

3. **Initialize database:**
   ```bash
   # If using local PostgreSQL, run:
   psql -U postgres -d medtrack -f schema.sql
   
   # Or if using Docker for DB only:
   docker-compose up -d postgres
   psql -h localhost -U postgres -d medtrack -f schema.sql
   ```

4. **Run the server:**
   ```bash
   # Development mode (with hot reload)
   npm run dev

   # Production mode
   npm run build
   npm start
   ```

## Environment Variables

See `.env.example` for all required environment variables:

- `NODE_ENV`: development | production | test
- `PORT`: Server port (default: 3000)
- `DB_HOST`: Database host
- `DB_PORT`: Database port (default: 5432)
- `DB_NAME`: Database name (default: medtrack)
- `DB_USER`: Database user (default: postgres)
- `DB_PASSWORD`: Database password (default: postgres)
- `JWT_SECRET`: Secret key for JWT tokens (required, min 32 chars)
- `JWT_EXPIRES_IN`: JWT expiration time (default: 7d)
- `GOOGLE_CLIENT_ID`: Google OAuth Client ID (required)
- `CORS_ORIGIN`: CORS allowed origin (default: *)

## API Documentation

Base URL: `http://localhost:3000/api`

All protected endpoints require authentication via Bearer token in the Authorization header:
```
Authorization: Bearer <JWT_TOKEN>
```

---

### Authentication

#### POST /api/auth/google

Authenticate user with Google OAuth ID token.

**Request Body:**
```json
{
  "idToken": "string (Google ID token)"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "string",
      "name": "string"
    },
    "token": "string (JWT token)"
  }
}
```

**Error Response (400/401):**
```json
{
  "success": false,
  "message": "string"
}
```

---

### Medicines

#### POST /api/medicines

Create a new medicine schedule.

**Headers:**
- `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "name": "string (required)",
  "dosage": "string (required, e.g., '500mg')",
  "frequency": "once_daily | twice_daily | custom (required)",
  "custom_times": ["HH:mm"] (optional, required if frequency is 'custom'),
  "start_date": "YYYY-MM-DD (required)",
  "duration_days": "number (required, positive integer)"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "user_id": "uuid",
    "name": "string",
    "dosage": "string",
    "frequency": "string",
    "custom_times": ["string"] (if frequency is 'custom'),
    "start_date": "date",
    "duration_days": "number",
    "end_date": "date",
    "created_at": "timestamp",
    "updated_at": "timestamp"
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "string"
}
```

---

#### GET /api/medicines

Get all medicines for the authenticated user.

**Headers:**
- `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "name": "string",
      "dosage": "string",
      "frequency": "string",
      "custom_times": ["string"] (if frequency is 'custom'),
      "start_date": "date",
      "duration_days": "number",
      "end_date": "date",
      "created_at": "timestamp",
      "updated_at": "timestamp"
    }
  ]
}
```

---

#### GET /api/medicines/:id

Get a specific medicine by ID.

**Headers:**
- `Authorization: Bearer <token>`

**URL Parameters:**
- `id`: Medicine UUID

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "user_id": "uuid",
    "name": "string",
    "dosage": "string",
    "frequency": "string",
    "custom_times": ["string"] (if frequency is 'custom'),
    "start_date": "date",
    "duration_days": "number",
    "end_date": "date",
    "created_at": "timestamp",
    "updated_at": "timestamp"
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "Medicine not found"
}
```

---

#### PUT /api/medicines/:id

Update a medicine schedule.

**Headers:**
- `Authorization: Bearer <token>`

**URL Parameters:**
- `id`: Medicine UUID

**Request Body (all fields optional):**
```json
{
  "name": "string",
  "dosage": "string",
  "frequency": "once_daily | twice_daily | custom",
  "custom_times": ["HH:mm"],
  "start_date": "YYYY-MM-DD",
  "duration_days": "number (positive integer)"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "user_id": "uuid",
    "name": "string",
    "dosage": "string",
    "frequency": "string",
    "custom_times": ["string"],
    "start_date": "date",
    "duration_days": "number",
    "end_date": "date",
    "created_at": "timestamp",
    "updated_at": "timestamp"
  }
}
```

**Error Response (400/404):**
```json
{
  "success": false,
  "message": "string"
}
```

---

#### DELETE /api/medicines/:id

Delete a medicine schedule.

**Headers:**
- `Authorization: Bearer <token>`

**URL Parameters:**
- `id`: Medicine UUID

**Response (204 No Content):**
No response body

**Error Response (404):**
```json
{
  "success": false,
  "message": "Medicine not found"
}
```

---

### Dose Logs

#### POST /api/doses

Log a dose as taken for a medicine.

**Headers:**
- `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "medicine_id": "uuid (required)"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "user_id": "uuid",
    "medicine_id": "uuid",
    "scheduled_time": "timestamp",
    "taken_at": "timestamp",
    "status": "taken",
    "created_at": "timestamp",
    "updated_at": "timestamp"
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "No pending dose found for this medicine"
}
```

---

#### GET /api/doses

Get dose history with optional filters.

**Headers:**
- `Authorization: Bearer <token>`

**Query Parameters (all optional):**
- `date`: YYYY-MM-DD format
- `medicine_id`: UUID
- `status`: "taken" | "missed" | "pending"

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "medicine_id": "uuid",
      "scheduled_time": "timestamp",
      "taken_at": "timestamp (if status is 'taken')",
      "status": "taken | missed | pending",
      "created_at": "timestamp",
      "updated_at": "timestamp",
      "medicine_name": "string",
      "dosage": "string"
    }
  ]
}
```

---

#### GET /api/doses/missed

Get all missed doses for the authenticated user (last 7 days).

**Headers:**
- `Authorization: Bearer <token>`

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "medicine_id": "uuid",
      "scheduled_time": "timestamp",
      "status": "missed",
      "created_at": "timestamp",
      "updated_at": "timestamp",
      "medicine_name": "string",
      "dosage": "string"
    }
  ]
}
```

---

### Error Responses

All endpoints may return the following error responses:

**400 Bad Request:**
```json
{
  "success": false,
  "message": "string",
  "errors": [
    {
      "path": "string",
      "message": "string"
    }
  ]
}
```

**401 Unauthorized:**
```json
{
  "success": false,
  "message": "Unauthorized" | "Invalid or expired token"
}
```

**404 Not Found:**
```json
{
  "success": false,
  "message": "string"
}
```

**500 Internal Server Error:**
```json
{
  "success": false,
  "message": "string"
}
```

---

## Database

The database schema is defined in `schema.sql`. When using Docker, the schema is automatically initialized on first startup.

Tables:
- `users` - User accounts
- `medicines` - Medicine schedules
- `dose_logs` - Dose tracking records

## Scheduled Jobs

- **Missed Dose Detection**: Runs every hour to mark pending doses as missed if they're past their scheduled time by more than 1 hour.

## Logging

Logs are written to:
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only
- Console output (always enabled)

## Development

```bash
# Run in development mode with hot reload
npm run dev

# Build for production
npm run build

# Run production build
npm start
```

## Project Structure

- **Services**: Class-based services that handle business logic
- **Controllers**: Handle HTTP requests and responses
- **Routes**: Define API endpoints with validation
- **Middleware**: Authentication and error handling
- **Models**: TypeScript interfaces for database models

## License

ISC
