# Deployment

Purpleclone is one Next.js application. The public website and the CMS share the process and one PostgreSQL database.

## Requirements

- Node.js 20 or newer
- PostgreSQL 16 or newer
- A persistent directory or S3-compatible bucket for media

## Environment

Copy `.env.example` to `.env` and set every required value. Do not commit `.env`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Long random secret reserved for session hardening |
| `NEXT_PUBLIC_SITE_URL` | Public origin used by canonical URLs, sitemap, and robots |
| `SEED_SUPER_ADMIN_EMAIL` | Super Admin email created by the seed |
| `SEED_SUPER_ADMIN_PASSWORD` | Super Admin password. Minimum 12 characters. Required only when seeding |
| `SEED_SUPER_ADMIN_NAME` | Display name for the seeded Super Admin |
| `MEDIA_STORAGE` | `local` or `s3` |
| `MEDIA_LOCAL_DIR` | Directory used when `MEDIA_STORAGE=local` |
| `MEDIA_MAX_BYTES` | Upload size limit |
| `S3_*` | Required when `MEDIA_STORAGE=s3` |

The seed script reads `SEED_SUPER_ADMIN_PASSWORD` from the environment and stores only a bcrypt hash. The password is never written into the repository.

## Local PostgreSQL

If no managed database is available:

```bash
sudo apt-get install -y postgresql
sudo service postgresql start
sudo -u postgres psql -c "CREATE USER purpleclone WITH PASSWORD 'choose-a-local-password' CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE purpleclone OWNER purpleclone;"
```

Set `DATABASE_URL` to that local database.

## Install and migrate

```bash
npm install
npx prisma migrate deploy
npm run db:seed
npm run build
npm start
```

Development:

```bash
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

The site listens on port 3000. Sign in at `/admin/login` with `SEED_SUPER_ADMIN_EMAIL` and the password you set in `SEED_SUPER_ADMIN_PASSWORD`.

## Production notes

- Terminate TLS in front of the Node process.
- Run `prisma migrate deploy` before starting a new release.
- Keep `MEDIA_LOCAL_DIR` on persistent storage, or set `MEDIA_STORAGE=s3`.
- Publishing content calls Next.js cache revalidation. A full redeploy is not required for content changes.
- `/admin` and `/api/admin` are disallowed in `robots.txt` and send `X-Robots-Tag: noindex`.
- Login and enquiry rate limits are stored in PostgreSQL (`RateLimitBucket`). The limiter is shared across application instances that use the same database, and it survives a process restart. Expired rows can be deleted with `DELETE FROM "RateLimitBucket" WHERE "resetAt" < NOW();`.
