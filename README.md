# HackHub

HackHub is a full-stack web application for student developers to create projects, form teams, browse hackathons, and get hackathon recommendations based on a selected tech stack.

The project includes a React + Vite frontend, an Express REST API, MongoDB with Mongoose, and a recommendation feature that uses local text embeddings with MongoDB Atlas Vector Search (with a local cosine-similarity fallback).

## Live

- Frontend: https://hackhub-self.vercel.app
- Backend API: https://hackhub-api-86m6.onrender.com
- Health check: https://hackhub-api-86m6.onrender.com/api/health

## Features

- **Authentication**: Register, login, and fetch the current user using JWT-based authentication.
- **Projects**: Create, list, search, filter, update, and delete projects. Update/delete actions are restricted to the project owner.
- **Teams**: Create teams, join/leave teams, and view team members.
- **Hackathons**: Browse and search hackathon entries stored in MongoDB.
- **Hackathon recommendations**: Submit a tech stack and receive ranked hackathon matches. The API uses Atlas `$vectorSearch` when the vector index is available and falls back to local cosine ranking over stored embeddings.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, Axios |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Auth | JSON Web Tokens (JWT), bcrypt |
| Recommendations | `@xenova/transformers` (MiniLM embeddings), MongoDB Atlas Vector Search |

## Project Structure

```text
HACKHUB-/
├── config/                 # Database connection
├── controllers/            # Route handlers (auth, projects, teams, hackathons)
├── middleware/             # JWT auth middleware
├── models/                 # Mongoose schemas
├── routes/                 # Express route definitions
├── services/               # Embedding model loader/generator
├── utils/                  # Shared helpers (validation, vector math)
├── seed/                   # Hackathon seed data and embedding/index scripts
├── scripts/                # Utility scripts (syntax check)
├── tests/                  # Unit/smoke tests
├── frontend/               # React + Vite client
│   └── src/
│       ├── components/     # UI and page components
│       ├── services/       # API client
│       └── utils.js        # Small frontend helpers
├── server.js               # API entry point
├── .env.example            # Backend environment template
└── README.md
```

## Prerequisites

- Node.js 18+ (Node 22 recommended)
- A MongoDB database (MongoDB Atlas recommended for vector search)

## Setup

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment variables

Create a backend `.env` file from the example:

```bash
cp .env.example .env
```

Set the required values:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
PORT=5000
CLIENT_URL=http://localhost:5173
```

For the frontend, create `frontend/.env` if needed:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Seed hackathon data (optional, required for recommendations)

```bash
npm run seed
```

This inserts sample hackathons and generates embeddings. The first embedding run downloads the MiniLM model locally.

To create the Atlas Vector Search index (once, on Atlas):

```bash
npm run create-index
```

If the Atlas index is missing or still building, the recommendation endpoint falls back to local cosine ranking.

### 4. Run the app

Start the backend:

```bash
npm start
```

Start the frontend (in another terminal):

```bash
npm run client
```

- API: `http://localhost:5000`
- Frontend: `http://localhost:5173`

## API Overview

Base URL: `/api`

| Method | Endpoint | Auth | Description |
|---|---|:---:|---|
| GET | `/health` | No | API and database status |
| POST | `/auth/register` | No | Register a user |
| POST | `/auth/login` | No | Login and receive JWT |
| GET | `/auth/me` | Yes | Get current user profile |
| GET | `/projects` | No | List/search projects |
| GET | `/projects/my` | Yes | List projects owned by current user |
| GET | `/projects/:id` | No | Get a project by ID |
| POST | `/projects` | Yes | Create a project |
| PATCH | `/projects/:id` | Yes | Update own project |
| DELETE | `/projects/:id` | Yes | Delete own project |
| GET | `/teams` | No | List teams |
| POST | `/teams` | Yes | Create a team |
| POST | `/teams/:id/join` | Yes | Join a team |
| POST | `/teams/:id/leave` | Yes | Leave a team |
| GET | `/hackathons` | No | List/search hackathons |
| GET | `/hackathons/:id` | No | Get hackathon by ID |
| POST | `/hackathons/recommend` | No | Recommend hackathons by tech stack |

## Scripts

```bash
npm run check        # Syntax check for backend files
npm run test:unit    # Vector math unit tests
npm run test:api     # API smoke tests (requires running server + DB)
npm run seed:data    # Seed hackathon data
npm run seed:embeddings  # Generate embeddings
npm run create-index # Create Atlas vector index
```

## Notes

- Do not commit real `.env` files or credentials.
- The recommendation endpoint returns a `method` field (`atlas-vector-search` or `local-cosine`) to indicate which search path was used.
- The frontend stores the JWT in `localStorage` and attaches it to API requests through an Axios interceptor.

## License

MIT
