# testGO

Responsive SSC CGL mock-test platform with student tests and an admin panel. Backend uses Supabase PostgreSQL.

## Environment variables

Set these in your hosting provider (do not commit real secrets):

- `DATABASE_URL`: Supabase Session Pooler connection string. Use the URI from Supabase Connect.
- `JWT_SECRET`: random secret, at least 32 characters.
- `ADMIN_USERNAME`: admin login username (default `admin`).
- `ADMIN_PASSWORD`: strong initial admin password, at least 12 characters. Required on first startup.
- `PORT`: supplied automatically by most hosts.

On first start, the server creates the required tables and seeds 12 practice questions. Change the admin password from the admin panel after first login.

## Local development

1. Copy `.env.example` to `.env` and fill in the values.
2. Run `npm install`.
3. Run `npm run dev`.

Never upload `.env` or share database credentials. `.env` is ignored by Git.
