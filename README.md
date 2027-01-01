# Purpleclone corporate website and CMS

This repository is the Purpleclone corporate website with an integrated content management system. It replaces the former bug-bounty installer.

The public site and the CMS share one Next.js application and one PostgreSQL database. Routine content changes are made in `/admin`. SajiloFlow remains the enterprise orchestration platform behind Purpleclone solutions. The CMS manages website content only.

## Run locally

1. Install Node.js 20+ and PostgreSQL.
2. Copy `.env.example` to `.env`.
3. Set `DATABASE_URL`.
4. Set `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD`. The password must be at least 12 characters and must come from the environment. It is not stored in git.
5. Install, migrate, seed, and start:

```bash
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open `http://localhost:3000` for the public site and `http://localhost:3000/admin/login` for the CMS. Sign in with the seeded Super Admin email and the password from `SEED_SUPER_ADMIN_PASSWORD`.

## Documentation

- [Deployment](docs/DEPLOYMENT.md)
- [Backup and recovery](docs/BACKUP_RECOVERY.md)
- [Testing report](docs/TESTING.md)

## Content model

Administrators can add solutions, industries, pages, articles, navigation items, and media without changing application code. Every solution is associated with SajiloFlow. Seeded copy uses the approved tagline, “Clone the vision, Power the Future.”, and the SajiloFlow positioning, “THE FOUNDATION OF CERTAINTY.”
