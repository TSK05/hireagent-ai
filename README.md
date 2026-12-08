# HireAgent AI

A local-first, single-user job application assistant. Review jobs, save cover-letter drafts and manually track submissions. React + Spring Boot + PostgreSQL. No paid AI API or browser automation is invoked by the app. **MVP, not a public production service.**

## Quick start (macOS / Linux)

Prerequisites: Java 21, Maven 3.9+, Node.js 22, Docker with Compose (or a local PostgreSQL 17 instance), Git. Install these using official downloads or your package manager; use a free local container runtime or Docker Desktop if eligible under its license.

In the project root:

```bash
cp .env.example .env
# Edit .env, replace POSTGRES_PASSWORD with a unique local password.
# Keep other values unless you need to customize them.
docker compose up -d db
set -a; source .env; set +a
cd backend
mvn spring-boot:run
```

In a second terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite development proxy sends `/api` to the backend at 127.0.0.1:8080. Both services bind to loopback, not the public network. If using an existing PostgreSQL instance, create the database and user manually with the same settings and skip `docker compose up`. The database is migrated by Flyway on first startup. Do not use the example password for real data.

## Your first application

1. Settings → paste approved resume facts (do not include sensitive IDs; the resume itself is not bundled).
2. Add job → enter title, company, location, verified HTTPS application link and description.
3. Jobs → select the job, review its requirements, and use **Draft template** or **Copy AI prompt** to paste into your existing ChatGPT subscription. The template is deterministic, not an LLM. Review and edit the output before saving.
4. Open the original listing to apply yourself. Only mark Applied after actual submission. Update Interview/Rejected manually.

## V3 local workflow

In Jobs, select a listing to view resume skill overlap. This is a local browser keyword comparison, not a hiring prediction or eligibility check. The draft template highlights skills mentioned in both the approved facts and the listing. No facts are sent to a third-party API.

In Add job, paste a JSON array of up to 50 verified listings with title, company, location, url and optional description. All rows are validated in the browser first, then saved individually through the existing API. Duplicate links are skipped and partial failures are reported. No applications are submitted. The known unsubmitted manual example listing at https://example.com/jobs/test can be removed after confirmation; actual job records are not deletable through this control.

To update from V2, stop both servers, run git pull --ff-only origin main, run npm install in frontend, and restart both services. Run npm audit to check the installed dependency tree. The Vite version is on the 6.4 security patch line; this does not guarantee zero advisories.

## V4 recruiter workspace

Open Recruiters in the sidebar. The interview and follow-up tracker works without Gmail: add a title, due date, type and optional notes. Reminders are saved in browser localStorage and show overdue/due-today/upcoming states; no background notifications or calendar synchronization.

Optional Gmail connection uses Google Identity Services and the Gmail API directly from the browser. Create your own Google Cloud project, enable Gmail API, configure Google Auth Platform consent for an external testing app, add your Gmail address as a test user, and create a Web application OAuth client. Add http://localhost and http://localhost:5173 as authorized JavaScript origins. Use http://localhost:5173 rather than the IP address. Enter the public client ID only, enable Google sign-in, connect Gmail and explicitly consent. Do not enter a client secret, password or token. See https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid and https://developers.google.com/workspace/gmail/api/quickstart/js.

Gmail read-only is a restricted scope. The search is limited to the first 25 recent matching message headers (sender, subject and date). No bodies or attachments are fetched. The browser token and retrieved headers remain in memory while on the Recruiters page; a manually saved reminder can contain the selected subject. Disconnect requests token revocation. Leaving the page clears the local token, but does not revoke the grant. Reauthorize when it expires. Categories are heuristics, not confirmed application outcomes. No sending, modification, automatic status change, background sync, or access via the ChatGPT Gmail connector. Google consent and verification restrictions may apply.

This remains a local-only prototype. Keep it on loopback. The browser reminder records and resume facts are not encrypted by the app. No Google OAuth credentials or user data are bundled in the repository.

## V5 application preparation

Open Prepare to see the review queue ranked using the stored role-match score and approved-resume keyword overlap (60% and 40% when both exist). Scores are heuristics, not probabilities. Test listings and already applied, interviewed, rejected or skipped jobs are excluded. Always verify the original listing and eligibility.

Choose a job to review matching resume evidence, generate/edit a cover letter, and save it to the existing application queue. Screening questions, answer drafts and a pre-application checklist are saved in browser localStorage. Suggestions quote relevant approved facts rather than making up qualifications. Salary, availability, experience duration and work authorization require user confirmation. The checklist does not change application status.

For AI-assisted writing, Copy complete AI prompt and manually paste into ChatGPT if you choose to share the included approved facts, job description and screening questions. Paste reviewed answers back into Prepare. There is no integrated model, API key, automatic external transmission, or submission. No new dependency or database migration is needed. Existing recruiter features are unchanged.

## V6 assisted applications

Open Apply in the sidebar. Enter reusable applicant details and save them locally. Select your approved PDF or DOCX (up to 10 MB) from your computer; the file stays in memory until you leave Apply and is never uploaded by HireAgent. Copy individual approved fields and reviewed cover-letter/screening drafts into the employer's form manually, and choose the actual resume file there.

After completing and successfully submitting the employer form yourself, verify the checklist, provide the actual submission date and explicitly confirm that it was submitted. Record confirmed application updates the existing job status to APPLIED. Date, method and optional notes remain in browser storage; past jobs without an explicit record display an unknown submission date. If local storage fails after a successful status update, the status remains recorded and the app reports the missing local date.

No cross-site autofill, automatic application, external submission, paid API, new dependency or database migration. Applicant information, drafts and history in browser storage are not encrypted; use only your own local device. Do not commit private information or resume files to GitHub. Existing V1–V5 features remain available.

## V7 optional Chrome autofill extension

The extension is an unpacked Manifest V3 Chrome extension. It uses activeTab and scripting only; no permanent host permissions, network calls, background job, or storage. Use a supported Chrome installation (Safari cannot load it as-is). In chrome://extensions enable Developer mode, select Load unpacked, and choose the repository's extension directory. Review the code and permissions before enabling it.

Open the HireAgent dashboard in Chrome, Apply, and save your applicant profile (including explicit given and family names if needed). Select a reviewable job and open the original listing. If the employer redirects to a different application form, manually verify its HTTPS URL and enter that exact URL in the Apply page. Copy private autofill packet, optionally including a reviewed cover letter. In the employer tab open the extension, paste the packet and click Preview fields. Select only approved fields, confirm, and click Fill selected fields. Review the result. Upload the resume, answer screening and eligibility questions, and submit yourself. Then return to Apply to record the confirmed submission.

The packet uses an exact HTTPS URL (fragment ignored), not broad host matching. Only visible, empty, recognized text inputs in a top-level form are supported; existing values, password forms, ambiguous duplicate labels, hidden fields, select elements, consent, CAPTCHAs, file uploads and sensitive questions are not filled. No guarantee for dynamic forms, iframe/shadow DOM, or every employer site. The extension's popup keeps the packet in memory only; the system clipboard may retain copied information. Clear it after use. A saved submission blocks export for that job, but duplicate applications on external services cannot be reliably detected. Existing V6 manual copy tools remain available.

To test the mapping logic: node --test extension/mapping.test.mjs. Live employer compatibility must be tested manually. Do not use autofill on sites that prohibit it.

## V8 daily job agent

Daily shows a configurable target (default 5), confirmed submissions recorded today in India time, a ranked queue and public listing freshness. Opening Daily checks up to 10 supported boards, with a six-hour cache. Recheck saved listings forces a refresh. Greenhouse and Lever board results are checked by provider posting ID; a missing ID is a warning, not proof of closure. Unsupported URLs and provider failures stay unknown. No records are automatically removed or marked closed.

Lever discovery is on demand: enter a verified public board slug and employer name, preview relevant India/global roles, then explicitly select up to 10 for import. It does not change the backend scheduled Greenhouse scan or add unverified employer names automatically. Both feeds are read through a bounded, fixed-host loopback Vite middleware; no arbitrary URL fetch or paid API. Daily uses localStorage for freshness and targets. Counts depend on manually recorded submission dates, not inferred activity.

The V8 extension adds a user-triggered Paste packet from clipboard button; if clipboard access is denied, use Command + V. The exact URL, field preview and approval checks remain. Existing V7 temporary Firefox add-ons can be reloaded in about:debugging after pulling the update. Restart Vite because its configuration changed.

## V9 optional local AI studio

AI Studio offers four draft tasks: cover letter, screening answer, job requirements and truthful resume improvements. Evidence and fit are deterministic heuristics, not an AI hiring prediction. Sensitive/eligibility screening questions require personal confirmation. Generate with local AI sends approved facts and a bounded job description excerpt to a fixed loopback endpoint at 127.0.0.1:8081/v1. The Vite middleware calls only /models and /chat/completions, rejects redirects and cross-site requests, and limits input size and concurrent generation. No external AI API, API credits, tools or automatic submissions are used. The model can hallucinate; check every claim. Review and explicitly approve output before copying or saving a letter to Jobs. Existing Prepare drafts are separate and are not overwritten. Screening drafts can be copied into Prepare manually.

No model is bundled. The app works without one using deterministic templates or manual ChatGPT prompts. Do not expose either local server publicly. A compatible llama.cpp CPU-only build is a candidate for older Intel Macs; current Ollama requires newer macOS. Verify OS, RAM, CPU and toolchain before attempting setup. Official references: https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md and https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF . On a compatible build, a small GGUF model can be loaded with llama-server -m /path/to/model.gguf --host 127.0.0.1 --port 8081 -c 4096 -ngl 0 . Start with a small model, close other heavy applications if necessary, and test the connection in AI Studio. Monterey compatibility and practical speed are not guaranteed; current prebuilt binaries may require newer macOS. No OS upgrade is required to use the fallback. Restart Vite after updating.

## V10 secured startup, review batch and backup

Stop the existing frontend, backend and llama-server with Control+C in their respective terminal tabs. Keep PostgreSQL running. From the repository root run `bash scripts/start-local.sh`. The script checks ports, attempts to open Postgres.app if necessary, then starts three local services in its own process groups. It refuses to kill pre-existing processes. Press Control+C in its dedicated terminal to stop those services. Logs are under ~/.hireagent/logs; treat them as private. You can instead start the secured AI alone with `bash scripts/start-ai.sh` and use the existing separate frontend/backend commands.

The AI startup script creates a random 256-bit key in ~/.hireagent/ai.key (permissions 600). It is not in the repository, browser, command line or a VITE environment variable. It restricts llama-server CORS to localhost/same-origin, disables its UI and prompt caching, and leaves tools off. Vite reads the key on the server side and checks that unauthenticated completions are rejected before sending approved facts. Do not paste the key into chat or commit it. This reduces exposure but does not make an old OS or a local development server a secure public service. Do not expose ports or enable tunnels. If an installed llama-server lacks the specified flags, stop and inspect its --help; do not bypass authentication.

System shows the last backend/database read result and an explicit secured model check. Daily draft batch selects up to three ranked jobs without saved letters, with supported board freshness confirmed within six hours and no obvious experience mismatch. Open Daily first. Generate is user-triggered, sequential, and results remain in memory until individually reviewed and saved. No daily background AI generation, application submission, or automatic job status changes. The priority score is heuristic, not a model prediction.

Backups: run `bash scripts/backup-db.sh` from the root. It uses your existing .env, creates a private custom-format PostgreSQL dump outside the repository, and checks the archive catalog. System can also download a private browser-data JSON snapshot (excluding Gmail tokens, attachments and key). Do not upload either backup to GitHub. Restore is deliberately manual; test a database dump in a separate empty database with pg_restore, not over your live database. Browser export is a raw key/value snapshot, not a one-click restore; consult the relevant localStorage keys and restore only to the correct trusted localhost origin after backing up current data. No recovery is claimed until a restore is tested. Backups are not encrypted by the app.

## V11 opt-in morning briefing

Open Briefing, enable daily preparation, and explicitly approve the private resume facts snapshot. The Vite process checks the schedule every 30 seconds and attempts preparation once per India calendar day at or after 08:15 IST, after the existing backend's 08:00 Greenhouse schedule. It reads saved jobs rather than launching a second discovery scan; if the backend missed 08:00, use Discover jobs manually. Mac must be awake, and Vite, backend, database and authenticated AI must be running. A failed or interrupted attempt is not automatically repeated that day; Run briefing now allows a manual retry. No cloud scheduler, automatic submission or email sending.

The scheduler checks up to ten supported public boards, shortlists up to ten jobs with an entry-level signal and current board presence, and attempts up to three new local AI cover-letter drafts. No job records or statuses change until individual human approval and save. Public-board presence is not proof of eligibility. If the AI is unavailable, a shortlist can still be produced. Results replace the previous briefing rather than accumulating a history.

The explicitly approved facts snapshot and latest briefing are stored unencrypted under ~/.hireagent/briefing.json (private directory mode 700, file mode 600). Update the snapshot after editing resume facts; deleting browser facts alone does not revoke it. Disable & clear private briefing removes the snapshot and report from active storage, preserves already saved job letters, and discards the result of any in-flight preparation (an already running inference may finish). The app does not implement secure disk erasure or automatic backup of this scheduler file. Restart Vite after updating. Use Run briefing now to test; the automatic time trigger and live service integration require local verification.

## V12 advanced discovery

Discover is an on-demand multi-provider scanner: Greenhouse (full descriptions), Lever global/EU and Ashby public listed postings. Add up to 20 verified employer board slugs, or reuse supported boards from saved jobs. Verify employer names; no employer directory is invented. The browser stores the directory locally. Read-only fixed-host feed requests are bounded, and failures are reported. Ashby listing presence checks are also available to Daily and Briefing for supported job URLs.

Filter software vs UI/UX/product design, India, UK, USA, Canada, Ireland, Germany, New Zealand and explicitly worldwide remote locations. Defaults prioritize entry-level signals and require positive sponsorship wording for international listings; you can include unclear experience or disable the sponsorship restriction. Country classification and experience are text heuristics, not proof of eligibility. Sponsorship classifications display excerpts from the listing; positive wording does not guarantee sponsorship. Remote alone is not worldwide. Review the original posting, employer and work authorization before importing.

The scanner deduplicates known provider identities and normalized URLs within the latest loaded job queue and results. The existing API rejects exact duplicate URLs. Review up to 100 matches and import up to 10 at a time. No submissions, paid APIs, or automatic multi-provider scheduled imports. The original 08:00 Greenhouse schedule and 08:15 Briefing remain unchanged; jobs manually imported from supported feeds can enter the briefing. Restart Vite after updating. Official Ashby public feed documentation: https://developers.ashbyhq.com/docs/public-job-posting-api .

## V13 intelligent recruiter assistant

Recruiters retains Gmail read-only OAuth and subject/sender/received-date metadata only (up to 25 recent matching messages per fetch). No additional Gmail scopes, background Gmail polling, automatic sending, body or attachment fetching. Filter possible interview, assessment, offer, rejection, outreach and follow-up signals. These are text heuristics, not confirmed outcomes. Date and time wording from a manually approved excerpt is shown verbatim; verify dates, time zones, sender identity and requirements yourself. Reminders require an explicitly chosen due date and are displayed in the app, not delivered as notifications.

The reply studio supports manual subjects and optional user-pasted excerpts up to 4000 characters, even without Gmail. It offers editable deterministic templates and optional authenticated local Qwen reply drafting through the existing single-request AI bridge. Never paste secrets, identity documents or confidential text. The model is instructed not to make commitments or invent facts, but every draft requires review. No sending capability exists; copy reviewed replies and send manually in Gmail if appropriate. No automatic application status updates. Reply content and mail results are held in page memory; explicitly saved reminders remain in browser storage and are included in the private browser export. Leaving Recruiters or disconnecting clears the studio. The Gmail OAuth connection and live inference require local testing.

## V14 interview coach

Interview provides 25 curated questions across Java, Python, SQL, Spring Boot, Frontend, DSA, UI/UX and HR. Choose a topic, mixed practice, or a saved job for topic-based selection. These are practice questions, not actual company interview questions. Hints and reference answers work without the local model. Optional feedback uses the existing authenticated AI bridge, sends only the selected question and entered answer, and is advisory; no code execution, numerical AI grading, hiring prediction, or resume disclosure. Avoid pasting secrets. Compare code manually or run it separately in your own trusted development environment.

The learner explicitly self-rates each answer after opening the reference. Only question ID, rating and date (up to 500 attempts) are stored in the local browser and included in browser backup; answers and AI feedback remain in page memory. The three-day plan prioritizes topics marked for review or with low practice coverage. Clear progress in Interview. No database migration or new dependencies.

## V15 command center and appearance

Overview provides a unified workspace for discovery, briefing, preparation, recruiter review and interview practice. The dashboard shows current saved job statuses separately from confirmed submission dates recorded in Apply. Seven-day activity uses India calendar dates, not inferred application dates or hiring conversion rates. Reminder and practice summaries come from this browser's saved records. Service indicators show the last successful database read, explicit local AI authentication checks and the last loaded briefing status.

Choose Light, Dark or System theme in the header; the appearance preference is saved locally. Navigation groups keep all existing workspaces accessible, with a collapsible menu on small screens. The React error boundary provides a reload screen for rendering errors (it cannot catch module-load or syntax errors). No database migration, dependency additions or paid API changes. Existing browser and database data remain in place. Automated tests cover dashboard calculations and navigation definitions; browser visual checks and full workflow smoke tests are still required on the user's Mac.

## V16 approved application assistance

Reload the Firefox temporary extension from extension/manifest.json after updating. Copy the private packet in Apply, open the exact employer form, and use Preview fields / Fill selected fields as before. V16 adds optional attachment and single-click submission on supported native HTML forms hosted by Greenhouse or Lever, only when both the original job URL and active target identify the same provider job. Custom career sites, Ashby, embedded forms, ambiguous controls, unsupported destinations, CAPTCHAs and other unsupported pages remain manual. Verify that employer terms allow assistance.

Select a PDF or DOCX up to 5 MB inside the extension, explicitly approve attachment, then verify the selected file and actual upload on the employer page. The employer may upload the file immediately on change. Manually complete screening questions, work authorization, declarations, consent and all unsupported inputs; never bypass CAPTCHA. Review every field and attachment on the actual page. Reopen the popup if needed and paste the same packet, click Check completed form, inspect the destination, approve the exact completed application, and click Submit this application once. A separate confirmation is required. The extension hashes current form state locally and checks it again before attempting one native button click. It does not call an application submission API, retry automatically, or bypass validation. Site-specific JavaScript may still change behavior; if the result is uncertain, verify before any manual retry.

No automatic Applied status or confirmation inference: verify the employer success page/email and explicitly record the successful application in Apply. The extension does not retain packets or resume bytes after the popup closes. Only activeTab and scripting permissions; no new paid APIs or database migrations. V16 uses conservative native form checks, so live compatibility may be limited. Tests cover URL identity and simulated form guards, not actual employer submissions. Do not use a real application as a dry-run; test review and attachment separately and only submit when genuinely ready.

## Free discovery

The backend can import public job listings via Greenhouse's read-only Job Board API. Find the employer's real public board token from its careers site, then set `GREENHOUSE_BOARDS=token1,token2` in `.env` (no more than 50 boards are used). Restart the backend with that environment loaded. Click Discover jobs or leave it running at 08:00 Asia/Kolkata for the scheduled run. The automated import caps new Greenhouse jobs at 10 per local calendar day for one running backend process. It does not run when your laptop/backend is off. The default configuration has **no boards** and returns a clear message; there are no fake sample jobs.

Greenhouse docs: https://docs.greenhouse.io/job-board.html

Discovery filters relevant titles, major Indian cities and explicitly global remote locations. It recognizes common entry-level title and description signals, rejects common senior titles and numeric experience requirements of two or more years, and reports counts scanned, matched, rejected, duplicate and unverified. A relevant listing with missing experience evidence can enter the review queue; it is not verified eligible. The score is a heuristic, not a hiring probability. Boards are fetched sequentially; configure a modest number for faster scans. It cannot reliably establish exact experience, sponsorship, salary, posting age or current eligibility. Recheck every job on its original page. Imported job source is the board token, not a validated legal employer name. Existing links are deduplicated by normalized HTTPS URL; equivalent URLs with different query parameters may still be duplicated. Stored listings are not automatically expired. LinkedIn, Indeed and Naukri are **manual link import only**; use your separate ChatGPT HireAgent daily report to source links. No logged-in scraping, automated application submission, paid TinyFish runs, background Gmail sync, or automatic synchronization with ChatGPT is implemented.

Additional public employer boards to consider: smartsheet, instead, bitgo, cloudsek. Their public board pages exist, but check every listing and the discovery report; actual entry-level openings vary. Add tokens to your existing .env rather than replacing database settings.

## Architecture

```
React dashboard -> Vite /api proxy -> Spring MVC controllers
                                      |-> JobStore (JdbcClient) -> PostgreSQL
                                      |-> Discovery (scheduled public GETs)
                                      |-> Matching (pure Java scoring)
```

- Java 21, Spring Boot 4.0.10, PostgreSQL 17, Flyway, JDBC; React 19 / Vite.
- `backend/`: API, migration, tests; `frontend/`: responsive dashboard, local resume facts, draft tools, logic tests.
- `compose.yaml`: local PostgreSQL with a persistent named volume.
- `.github/workflows/ci.yml`: frontend build and tests; backend verification against a CI PostgreSQL service. Check GitHub Actions after publishing.
- `private/` and `.env` are ignored. Do not commit private resumes or credentials. Drafts in the database and facts in localStorage are **not encrypted at rest** by the application.

## API

All routes use `/api`. For write requests send `Content-Type: application/json` and `X-HireAgent-Local: 1` (a local cross-site request defense, not authentication).

| Method | Route | Body / purpose |
|---|---|---|
| GET | `/health` | Process health; not a DB readiness probe |
| GET | `/jobs` | Latest 500 saved jobs |
| POST | `/jobs` | `{title,company,location,url,description}`; 409 on exact duplicate |
| PATCH | `/jobs/{id}/status` | `{status}`; REVIEW, READY, APPLIED, INTERVIEW, REJECTED, SKIPPED |
| PUT | `/jobs/{id}/draft` | `{draft}`; save editable draft |
| POST | `/discover` | `{}`; import and report warnings |

Example from a terminal (or use Postman):

```bash
curl http://localhost:8080/api/health
curl -X POST http://localhost:8080/api/jobs \
  -H 'Content-Type: application/json' -H 'X-HireAgent-Local: 1' \
  -d '{"title":"Junior Java Developer","company":"Example only","location":"India","url":"https://example.com/jobs/test","description":"Test listing, not a real job"}'
```

## Tests and verification

```bash
cd frontend && npm test && npm run build
# From root, with environment loaded and PostgreSQL running:
RUN_DB_TESTS=true mvn -f backend/pom.xml verify
```

The frontend has pure logic tests; backend JUnit tests cover matching and safe links, plus an opt-in PostgreSQL persistence test. CI is configured but not executed until pushed. A complete browser/API build needs dependencies and a running PostgreSQL instance. Run it and check the results before relying on this app. After `npm install`, commit the generated `package-lock.json` for reproducible dependency resolution. Review dependency/security updates before publishing.

## Publish to GitHub (free)

The source is ready for its own repository. Create an **empty private** repository named `hireagent-ai` at https://github.com/new (no README or license). After extracting the archive, from its root:

```bash
git init -b main
git add .
git commit -m "Initial local-first HireAgent MVP"
git remote add origin https://github.com/TSK05/hireagent-ai.git
git push -u origin main
```

If using GitHub CLI with an authenticated account, an alternative after committing is `gh repo create hireagent-ai --private --source=. --remote=origin --push`. Do not run both remote creation methods. GitHub may ask you to authorize Git or CLI; never paste a token into chat. Use your actual account/remote if different.

## Production boundary / future phases

This is a personal localhost prototype, not a multi-user service. The loopback and request-header protections are not a substitute for user authentication or authorization. Do not expose it through a public tunnel or deploy it on a public server. Before any hosted version: implement authentication, per-user data isolation, CSRF protections and TLS, audited status events, pagination, job freshness and eligibility verification, rate limits, secret management, DB backup/restore, encrypted storage, privacy controls, dependency auditing and full integration/end-to-end tests. Optional local Ollama inference is a future feature; ChatGPT Plus does not include API credits. Hosting or third-party services may incur costs. For a zero-cost path, keep it local.
