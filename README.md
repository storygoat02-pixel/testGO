# testGO — Full-stack SSC CGL test platform

## Included
- Responsive student-facing test app
- Admin username/password login
- Password hashes stored with bcrypt
- Signed admin session token (8-hour expiry)
- Protected admin APIs
- Create, edit and delete questions
- Difficulty levels and four-option MCQs
- Test duration and negative-marking settings
- Results dashboard and saved attempts
- SQLite database created automatically

## Requirements
Node.js 18 or newer.

## Start
1. Extract the ZIP.
2. Open a terminal in the project directory.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Change `JWT_SECRET` to a long random secret before deployment.
6. Optionally change `ADMIN_USERNAME` and `ADMIN_PASSWORD` before the first run.
7. Run `npm run dev`.
8. Open `http://localhost:5173`.

The API runs at `http://localhost:4000`.

## First admin login
Username: `admin`
Password: `TestGO@2026`

Change this password from Admin Panel → App settings → Change admin password.
The initial admin is created only when the SQLite database has no admin row. If you already ran the app, changing `.env` will not reset an existing admin password.

## Important production notes
- This project is ready to run locally. It is not publicly hosted by this ZIP.
- Before publishing online, set a strong unique `JWT_SECRET`, set a strong admin password, use HTTPS, and deploy the Node API and persistent SQLite storage together.
- The current demo results endpoint accepts anonymous student attempts; admin management routes remain protected.
- Negative marking is saved as an admin setting; the current simple student score display is correct-answer count and does not yet deduct negative marks.
- Add rate limiting, CSRF protections, backups, and a production hosting setup before a high-stakes public launch.
