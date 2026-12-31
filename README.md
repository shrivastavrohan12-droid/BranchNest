# BranchNest

A MERN-based repository hosting and issue-tracking application with a lightweight version-control CLI.

## Local development (Windows)

1. Ensure the root `.env` contains `MONGODB_URI`, `JWT_SECRET_KEY`, and optionally `PORT=3000`.
   Use [backend/.env.example](backend/.env.example) as the safe variable reference; do not commit real values.
2. In one PowerShell window:

   ```powershell
   cd backend
   npm install
   npm start
   ```

3. In another PowerShell window:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend URL can be changed with `frontend/.env` using `VITE_API_URL` (default: `http://localhost:3000`). The backend exposes a health check at `GET /health`.

## Verification

- Backend tests: `cd backend; npm test`
- Frontend lint, tests, and build: `cd frontend; npm run lint; npm test; npm run build`

## CLI

Run from a project folder with the backend entry point: `node <path-to-backend>/index.js init` (creates a `.branchnest` folder), then `add <file>`, `commit "message"`, or `revert <commitID>`. Remote `push` and `pull` require the optional R2/S3 variables shown in [backend/.env.example](backend/.env.example).
