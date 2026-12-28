# Talent IQ

![CI](https://github.com/coughlmao/MERN-Interview-Platform-talent-IQ/actions/workflows/ci.yml/badge.svg)
![CodeQL](https://github.com/coughlmao/MERN-Interview-Platform-talent-IQ/actions/workflows/codeql-analysis.yml/badge.svg)

A full-stack interview platform that enables developers to conduct live coding interviews with real-time video calling, chat, and an in-browser code editor.

Built with React, Node.js, Express, MongoDB, TypeScript, Clerk, Stream Video/Chat, and a custom execution engine.

## Features

- Secure authentication with Clerk
- Create and join live interview sessions
- Real-time video calling using Stream Video
- Real-time chat using Stream Chat
- Monaco Editor with syntax highlighting
- Execute Python and JavaScript code inside isolated temporary workspaces
- Active and recent interview sessions
- Session lifecycle management
- Responsive UI built with Tailwind CSS & DaisyUI

## Tech Stack

### Frontend

- React
- Vite
- TypeScript
- Tailwind CSS
- DaisyUI
- TanStack Query
- Clerk
- Monaco Editor

### Backend

- Node.js
- Express
- TypeScript
- MongoDB
- Mongoose
- Clerk
- Inngest
- Pino Logger

### Real-time

- Stream Video
- Stream Chat

### Code Execution

A custom execution service supporting:

- Python
- JavaScript
- Java ⚠️ (architecture implemented; disabled in the hosted deployment because the standard Render Node runtime does not include a JDK)

Each execution:

- creates an isolated temporary workspace
- runs inside its own process
- supports stdin input
- enforces configurable execution timeouts
- cleans up temporary files automatically after execution

The execution service was designed to be extensible so additional language runners can be added with minimal changes.

## Project Structure

```text
.
├── backend
│   ├── src
│   │   ├── controllers
│   │   ├── errors
│   │   ├── execution
│   │   ├── lib
│   │   ├── middlewares
│   │   ├── models
│   │   ├── routes
│   │   ├── types
│   │   ├── utils
│   │   ├── app.ts
│   │   └── server.ts
│   └── package.json
│
├── frontend
│   ├── src
│   │   ├── api
│   │   ├── components
│   │   ├── data
│   │   ├── hooks
│   │   ├── lib
│   │   ├── pages
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
│
└── package.json
```

# Local Setup

## Prerequisites

- Node.js 20+
- npm
- MongoDB Atlas (or local MongoDB)
- Clerk Application
- Stream Application

## Installation

Clone the repository.

```bash
git clone <repo-url>
cd <repo-name>
```

Install dependencies.

```bash
npm install
```

## Environment Variables

### Backend

Create:

```
backend/.env
```

```env
PORT=3000
NODE_ENV=development

DB_URL=

CLIENT_URL=http://localhost:5173

CLERK_SECRET_KEY=

STREAM_API_KEY=
STREAM_API_SECRET=

INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=

PYTHON_SERVICE_URL=http://localhost:8000
AI_SECRET_KEY=
```

---

### Frontend

Create:

```
frontend/.env
```

```env
VITE_API_BASE_URL=http://localhost:3000/api

VITE_CLERK_PUBLISHABLE_KEY=

VITE_STREAM_API_KEY=
```

Safe templates are available at `backend/.env.example` and `frontend/.env.example`.
Copy them to `.env` files and keep the populated files out of version control.

## Running the Application

From the project root:

Backend

```bash
npm run dev --workspace backend
```

Frontend

```bash
npm run dev --workspace frontend
```

## Available API Endpoints

### Chat

```
GET /api/chats/token
```

Returns a Stream authentication token.

---

### Sessions

```
POST /api/sessions
```

Create a session.

```
GET /api/sessions/active
```

Fetch active sessions.

```
GET /api/sessions/my-recent
```

Fetch recently completed sessions.

```
GET /api/sessions/:id
```

Fetch session details.

```
POST /api/sessions/:id/join
```

Join a session.

```
POST /api/sessions/:id/end
```

End a session.

---

### Code Execution

```
POST /api/execute
```

Execute code.

Supported languages:

- Python
- JavaScript

## Deployment

The project is configured to deploy on Render.

### Build Command

```bash
npm run build
```

### Start Command

```bash
npm start
```

## Environment Variables (Production)

```env
NODE_ENV=production

DB_URL=

CLIENT_URL=

CLERK_SECRET_KEY=
VITE_CLERK_PUBLISHABLE_KEY=

STREAM_API_KEY=
STREAM_API_SECRET=
VITE_STREAM_API_KEY=

VITE_API_BASE_URL=

INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=
```

## Code Execution Notes

The execution engine is intentionally lightweight and designed for demonstration purposes.

Current deployment supports:

- JavaScript
- Python

Although the architecture is extensible, Java execution requires a Java Development Kit (JDK), which is not available on Render's standard Node.js runtime. Additional languages can be enabled in environments where the required compilers or interpreters are installed.

## Development Practices

The backend uses:

- TypeScript (Strict Mode)
- ESLint
- Centralized logging with Pino
- Custom error handling
- Typed Express request extensions
- Environment variable validation
- Modular execution service architecture

## Future Improvements

- Dockerized code execution sandbox
- WebSocket collaborative editing
- Recording interview sessions
- Admin dashboard
- Interview analytics
- Additional language support

## License

This project is licensed under the [MIT License](LICENSE).
