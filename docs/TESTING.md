# Testing report

Date: 2027-01-01

This report covers the Purpleclone corporate website and CMS in this repository. Tests ran against local PostgreSQL and the production Next.js build.

## Automated tests

Command: `npm test`

Result: 8 tests passed.

Covered:

- Role permissions, including viewer read-only access and author inability to publish
- Workflow rule that a draft must move to review before publication
- Safe links and video embed allowlisting
- Structured content blocks
- Super Admin password stored as a bcrypt hash from `SEED_SUPER_ADMIN_PASSWORD`
- Creating and publishing a new solution, industry association, and landing page in the database
- Draft solutions excluded from the published query
- Enquiry notes omitted from a public enquiry projection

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

## Browser checks

Verified in a browser against the running site:

- Home page shows the Purpleclone wordmark, “Clone the vision, Power the Future.”, and “THE FOUNDATION OF CERTAINTY.”
- Company, platform, solutions, industries, insights, and contact pages render CMS content
- Contact form submission shows the success message
- Signed-out `/admin` redirects to login
- Super Admin login opens the dashboard with content counts and quick actions, and no analytics charts
- Media upload stores an image and shows it in the library
- A new solution, Field Service Orchestration, was created, associated with SajiloFlow and an industry, given an uploaded image, and published
- A landing page with the same slug was created and published
- Both `/solutions/field-service-orchestration` and `/field-service-orchestration` rendered publicly
- The browser enquiry appeared in `/admin/enquiries` and on the enquiry detail page

The first browser pass published directly from draft because the status control offered every status. That control now offers only the next allowed workflow step, and the server rejects a skipped step. A later browser check confirmed the home hero secondary button “View SajiloFlow” is readable, and the published Field Service Orchestration page still loads.

## Gaps against the acceptance criterion

The acceptance criterion is that a non-technical administrator can launch a new industry solution, create its landing page, associate it with SajiloFlow, upload media, and publish without a source-code change. The browser pass completed that path.

Remaining gaps:

- The section editor is form-based. It supports the required section types, but tables, video embeds, and two-column blocks are stored by the renderer and are not all exposed as dedicated editor controls.
- Platform capabilities and FAQs are seeded and rendered, and the platform profile is editable. Adding a new capability or FAQ row is not yet a separate admin form.
- Media usage counts cover featured and selected images. Media referenced only inside a page section is not yet included in the usage check.
- Rate limiting is in-process memory, which resets when the Node process restarts.
- S3-compatible storage is implemented behind the storage interface. This environment verified local disk storage.
- Cache revalidation runs after publish. This build uses dynamic rendering for public pages, so published changes appear on the next request.
- Seeded solutions are starter catalog records written for the CMS. They are not customer case studies, certifications, or performance metrics.
