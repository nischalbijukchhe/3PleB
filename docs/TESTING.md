# Testing report

Date: 2027-01-01

This report covers the Purpleclone corporate website and CMS in this repository. Tests ran against local PostgreSQL and the production Next.js build.

## Automated tests

Command: `npm test`

Result: 12 tests passed.

Covered:

- Role permissions, including viewer read-only access and author inability to publish
- Workflow rule that a draft must move to review before publication
- Safe links, YouTube URL normalization, and rejection of unknown video hosts
- Structured content blocks, including stripping angle brackets from editor text
- Media ids found inside nested page-section content
- Deletion blocked when published page content references a media asset inside a section
- Dashboard time formatting that does not emit raw ISO strings
- Super Admin password stored as a bcrypt hash from `SEED_SUPER_ADMIN_PASSWORD`
- Creating and publishing a new solution, industry association, and landing page in the database
- Draft solutions excluded from the published query
- Enquiry notes omitted from a public enquiry projection
- Rate-limit counts stored in PostgreSQL

Command: `npm run build`

Result: production build succeeded.

## HTTP checks

Against `http://localhost:3000` after `npm start`:

| Check | Result |
| --- | --- |
| `/`, `/company`, `/platform`, `/solutions`, `/industries`, `/insights`, `/contact` | 200 |
| Published solution and insight detail pages | 200 |
| Unknown solution slug | 404 |
| `/sitemap.xml` lists published content and omits `/admin` | Pass |
| `/robots.txt` disallows `/admin` and `/api/admin` | Pass |
| `/admin` without a session | Redirects to `/admin/login` |
| `/api/admin/enquiries/export` without a session | 401 |
| Public `GET /api/enquiries` | 404 |
| Contact form `POST /api/enquiries` with consent | Accepted |
| Valid Super Admin login | Session created, dashboard 200 |
| Invalid password | Redirects to login error |
| Authenticated enquiry export | CSV download, no internal notes |
| Dashboard recent modifications | Readable times such as `1 Jan 2027, 09:37 UTC` |

## Browser checks

The first browser pass created Field Service Orchestration and its landing page.

A later browser retest completed the acceptance path again:

- Dashboard recent modifications showed readable UTC times, not raw ISO strings
- A visible image was uploaded and appeared in the media library
- Partner Operations Desk was created, associated with SajiloFlow, given the uploaded image, linked to Payments, and moved Draft → Review → Approved → Published
- A landing page was created with the section editor: heading, paragraph, table, and two-column layout, with desktop and mobile preview
- The landing page was published through the same workflow
- `/solutions/partner-operations-desk` and `/partner-operations-desk` rendered publicly, including the table and two columns
- The media library showed the uploaded image as used
- A platform FAQ was added, appeared on `/platform`, and was then removed from the admin form

## Rate limiting

Login and enquiry limits are stored in PostgreSQL table `RateLimitBucket`. The limiter is shared by every application instance that uses the same database, and the counts survive a process restart.

## Gaps against the acceptance criterion

The acceptance criterion is that a non-technical administrator can launch a new industry solution, create its landing page, associate it with SajiloFlow, upload media, and publish without a source-code change. The browser retest completed that path.

Remaining gaps:

- S3-compatible storage is implemented behind the storage interface. This environment verified local disk storage.
- Cache revalidation runs after publish. This build uses dynamic rendering for public pages, so published changes appear on the next request.
- Seeded solutions are starter catalog records written for the CMS. They are not customer case studies, certifications, or performance metrics.
- Status changes reload the editor. The form does not show a separate success banner after “Update status”.
- The repository has no CI workflows.
