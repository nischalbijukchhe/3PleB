# Backup and recovery

The CMS stores content, users, sessions, enquiries, and audit logs in PostgreSQL. Uploaded files live in local storage or an S3-compatible bucket.

## What to back up

1. PostgreSQL database
2. Media objects in `MEDIA_LOCAL_DIR` or the S3 bucket
3. The environment file, stored separately from the repository

Do not rely on the application source tree as a content backup. Published copy lives in the database.

## Database backup

```bash
pg_dump --format=custom --file="purpleclone-$(date +%Y%m%d).dump" "$DATABASE_URL"
```

Keep dumps encrypted and off the application host. Retain at least one dump from before each migration.

## Database restore

```bash
createdb purpleclone_restore
pg_restore --clean --if-exists --dbname="$DATABASE_URL" purpleclone-YYYYMMDD.dump
npx prisma migrate deploy
```

After restore, sign in and confirm that pages, solutions, media references, and enquiries are present. Sessions created after the dump will not exist; administrators sign in again.

## Media backup

Local storage:

```bash
tar -czf "purpleclone-media-$(date +%Y%m%d).tar.gz" -C "${MEDIA_LOCAL_DIR:-./storage/uploads}" .
```

S3-compatible storage: enable bucket versioning and copy objects to a second bucket or account.

Restore media before opening the site. Database rows point at storage keys. A database restore without the matching files leaves broken media URLs.

## Recovery order

1. Restore PostgreSQL.
2. Restore media.
3. Set environment variables, including `DATABASE_URL` and media settings.
4. Run `npx prisma migrate deploy` if the restored dump is behind the current schema.
5. Start the application and verify `/`, `/admin/login`, and one media URL.

## Seed after a total loss

If no dump exists, migrate an empty database and run `npm run db:seed` with `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` set. Seeding recreates starter content and the Super Admin. It does not recreate later editorial changes or enquiries.
