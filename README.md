# Film & TV Tracker (Nest.js + Vue.js)

Fullstack CRUD tracker for films and TV episodes.

## Stack

- Backend: Nest.js + TypeORM + PostgreSQL
- Frontend: Vue 3 + Vite + Radix Vue + vanilla CSS

## Features

- Create/read/update/delete watch entries
- Entry type: `film` or `episode`
- Series support for episodes (`Series` entity + association)
- Fields per entry:
  - `title`
  - `dateWatched`
  - `genres` (string array)
  - `rating` (1-5)
  - `description`
  - `imageUrl` (optional; placeholder shown when empty)
- Guarded write routes (`POST` and `PATCH`) using `x-write-token` header
- List page with text search + genre dropdown filter (Radix Select)

## Project Structure

- `/Users/Fred/Documents/codex-test/backend` Nest.js API
- `/Users/Fred/Documents/codex-test/frontend` Vue app

## Backend Setup

Environment variables (with defaults used in code):

- `DB_HOST` (default: `localhost`)
- `DB_PORT` (default: `5432`)
- `DB_USER` (default: `postgres`)
- `DB_PASSWORD` (default: `postgres`)
- `DB_NAME` (default: `film_tracker`)
- `WRITE_TOKEN` (default: `dev-write-token`)

Run:

```bash
cd backend
npm install
npm run start:dev
```

API base URL: `http://localhost:3000/tracker`

## Frontend Setup

Run:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## API Endpoints

Entries:

- `GET /tracker/entries`
- `GET /tracker/entries/:id`
- `POST /tracker/entries` (guarded)
- `PATCH /tracker/entries/:id` (guarded)
- `DELETE /tracker/entries/:id`

Series:

- `GET /tracker/series`
- `POST /tracker/series` (guarded)

## Example Create Entry Payload

```json
{
  "entryType": "episode",
  "title": "Pilot",
  "dateWatched": "2026-02-16T00:00:00.000Z",
  "genres": ["Drama", "Mystery"],
  "rating": 4,
  "description": "Strong start and good pacing.",
  "imageUrl": "https://example.com/image.jpg",
  "seriesId": 1
}
```
