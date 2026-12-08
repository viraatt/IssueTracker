# Mini Issue Tracker

A full-stack MERN issue management application with JWT authentication stored in HTTP-only cookies. Users can register, log in, and securely create, search, filter, update, and delete their own issues with strict per-user ownership enforcement.

## Run Locally

1. Configure `server/.env` (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`).
2. Start backend (`cd server && npm run dev`) and frontend (`cd client && npm run dev`).