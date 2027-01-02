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
- Execute Python and JavaScript code in per-request temporary workspaces (Java when a JDK is available)
- AI coding assistant with streaming chat responses
- Automatic cleanup of abandoned participants via heartbeat and a scheduled job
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
- Java (requires a JDK; the hosted Render deployment does not include one, so Java requests fail with a clear "command not installed" error there)

Each execution:

- creates a temporary workspace per execution and runs each submission in its own process (no container-level isolation)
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
AI_SECRET_KEY=</code></pre>

Both assistant variables are optional. Leave them unset to disable the AI assistant; `POST /api/assist/ask` then returns `503`.

---

### Frontend

Create:

```

frontend/.env

````

```env
VITE_API_BASE_URL=http://localhost:3000/api

VITE_CLERK_PUBLISHABLE_KEY=

VITE_STREAM_API_KEY=
````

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

All routes are under `/api`. Application routes require a Clerk session (session cookie or
`Authorization: Bearer <jwt>`); `/api/inngest` is the exception, mounted directly on Inngest's
handler and verified with Inngest's signed-request mechanism rather than Clerk. Unauthenticated
requests to Clerk-protected `/api/*` return `401` with `{"message":"Unauthorized"}`; browser
navigations redirect to `/sign-in`.

### Common responses

| Status          | Body                          | When                                                                                           |
| --------------- | ----------------------------- | ---------------------------------------------------------------------------------------------- |
| 200 / 201 / 204 | JSON (204 is empty)           | Success                                                                                        |
| 400             | `{"message": string}`         | Invalid id format, Zod validation failure, or invalid state (e.g. joining a completed session) |
| 401             | `{"message": "Unauthorized"}` | Missing or invalid Clerk session                                                               |
| 403             | `{"message": string}`         | Not the host/participant, or a non-host trying to end a session                                |
| 404             | `{"message": string}`         | Session not found                                                                              |
| 409             | `{"message": string}`         | Joining a full session, or the session changed concurrently                                    |
| 502             | `{"error": string}`           | Stream cleanup failed while leaving; the session claim was restored                            |
| 429             | `{"error": string}`           | Rate limit (10/min execute, 20/min assistant)                                                  |

Validation schemas are Zod schemas in `backend/src/lib/validation.ts`. The
assistant schema is passthrough, so extra provider fields are allowed.

### Chat

```
GET /api/chats/token
```

Returns a Stream Chat token for the current user.

Response `200`:

```json
{ "token": "string", "userId": "clerkId", "userName": "name", "image": "url" }
```

---

### Sessions

```
POST /api/sessions
```

Create a session.

Body:

```json
{ "problemTitle": "Two Sum", "difficulty": "easy" }
```

Response `201`: `{ "session": ... }`. Creates the Stream call/chat and rolls
back the database record if resource creation fails.

```
GET /api/sessions/active
```

Fetch active sessions.

Response `200`: `{ "sessions": [...] }` — up to 20 most recently created active
sessions, with host/participant name, profile image, and Clerk ID for
membership checks (email is not included).

```
GET /api/sessions/my-recent
```

Fetch recently completed sessions.

Response `200`: `{ "sessions": [...] }` — up to 20 most recent completed
sessions where the caller is host or participant.

```
GET /api/sessions/:id
```

Fetch session details.

Response `200`: `{ "session": ... }` with populated host/participant. Only the
host or a participant may access it; others get `403`.

```
POST /api/sessions/:id/join
```

Join a session. The join claims an active session with no
participant in MongoDB, then adds the participant to the Stream chat channel
and call membership. The host cannot join their own session as participant.

Response `200`: `{ "session": ... }`. If Stream membership fails, the
participant claim is rolled back and any partial Stream additions are removed;
the reconciliation job also repairs drift.

Errors: `400` for host/completed sessions, `404` if missing, `409` if full.

```
POST /api/sessions/:id/heartbeat
```

Notify the server that the participant is still active, so the session is not
cleaned up as abandoned. Refreshes `participantLastActiveAt` for participants;
the frontend calls it immediately and every 30 seconds. Participants inactive
for 10 minutes are cleared by the Inngest job.

Response `204` (no content). `404` if the session does not exist.

```
POST /api/sessions/:id/leave
```

Leave a session as a participant. The host cannot leave; use End Session
instead. Stream chat and call membership are removed first, then the MongoDB
participant claim is cleared.

Response `200`: `{ "session": ..., "message": "Left session successfully" }`.
`403` for the host or a non-participant, and `409` if the session changed
concurrently. If Stream removal fails, MongoDB is unchanged and the endpoint
returns `502` so the client can retry. If the claim update fails after Stream
removal, membership is restored when the participant is still recorded; the
reconciliation job repairs any remaining drift.

```
POST /api/sessions/:id/end
```

End a session. Host only; marks the session completed and deletes the Stream
call/chat. Deletion failures are logged rather than failing the request.

Response `200`: `{ "session": ..., "message": "Session ended successfully" }`.
`400` if already completed, `403` for non-hosts.

### Stream membership reconciliation

MongoDB is the source of truth for session membership. For every active
session, the expected Stream members are the host and the participant (when
assigned). A scheduled Inngest function (`reconcile-session-members`, every
five minutes) compares that state with the Stream chat channel and video call
membership and adds missing members or removes extras. Joins claim the database
before adding Stream membership, and leaves remove Stream membership before
clearing the database claim, so a user is never present in Stream without a
MongoDB participant record.

---

### Code Execution

```
POST /api/execute
```

Execute code.

Body:

```json
{ "language": "python", "code": "print('hello')", "input": "" }
```

Supported languages:

- Python
- JavaScript
- Java (requires a JDK)

Response `200`: `{ "success": boolean, "output": string, "error": string }`.
Runtime/compile failures (nonzero exit, timeout, oversized output, missing JDK)
return `200` with `success: false` and the diagnostic in `error`.

Limits: 50 KB code, 1 MB output, 5s compile / 3s run, 10 requests/min per IP.
`400` for an unknown language or empty code.

---

### AI Assistant

```
POST /api/assist/ask
```

Send a prompt to the AI coding assistant and receive a streaming (SSE) response.
The request body is proxied to the Python assistant service, which must be
reachable at `PYTHON_SERVICE_URL`. Requires authentication and is rate-limited
(20/min).

Body (extra fields are passed through):

```json
{
  "problem_id": "string",
  "problem_context": { "title": "string", "description": "string", "constraints": [] },
  "execution_context": {
    "language": "javascript",
    "user_code": "string",
    "compiler_output": "string"
  },
  "chat_history": [{ "role": "user", "content": "string" }]
}
```

Only the `chat_history` array type is validated; message objects and other
fields pass through unchanged. With a non-empty `chat_history`, the response is
`text/event-stream` with `data:` chunks ending in `data: done`. The proxy signs
upstream requests with an HMAC `X-Signature`/`X-Timestamp` that the Python
service verifies.

Without `chat_history`, the endpoint returns `200` with
`{ "answer": "AI microservice pre-warming initiated..." }` and pings
`/health-ping` instead of streaming.

Both `PYTHON_SERVICE_URL` and `AI_SECRET_KEY` are optional: without either, the
endpoint returns `503` with `{ "error": "AI assistant is not configured." }`
instead of proxying. `400` when `chat_history` is present but not an array;
`500` with `{ "error": "AI assistant unavailable" }` if upstream fails before
streaming starts (an SSE error event is used once headers are sent).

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

PYTHON_SERVICE_URL=
AI_SECRET_KEY=
```

## Code Execution Notes

The execution engine is intentionally lightweight and designed for demonstration purposes.

Current deployment supports:

- JavaScript
- Python

Although the architecture is extensible, Java execution requires a Java Development Kit (JDK), which is not available on Render's standard Node.js runtime; Java requests there return a "command not installed" error instead of running. Additional languages can be enabled in environments where the required compilers or interpreters are installed.

## Development Practices

The backend uses:

- TypeScript (Strict Mode)
- ESLint
- Centralized logging with Pino
- Custom error handling
- Typed Express request extensions
- Environment variable validation
- Schema validation (Zod)
- Tests (Vitest)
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
