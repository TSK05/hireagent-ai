# HireAgent AI Cloud V17

Separate deployment branch: deploy/cloud-v17. Existing local main branch is unchanged.

This Docker image compiles the V16 React frontend and serves it through the Java 21 Spring Boot application on the same HTTPS origin. Cloud API endpoints require a high-entropy owner access key. There are no automatic applications or paid APIs.

## Render free web service settings
- Runtime: Docker; root directory: repo root; Dockerfile: Dockerfile
- Region: Singapore; Free plan
- Branch: deploy/cloud-v17
- Database: Render Postgres 17 in the same region, temporarily Free.
- Required env: HIREAGENT_CLOUD=true, HIREAGENT_BIND_ADDRESS=0.0.0.0,
  HIREAGENT_CLOUD_TOKEN (random 32+ character secret), POSTGRES_HOST,
  POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD.
- Port is injected by Render via PORT, default 8080.
- Readiness endpoint: /api/health (not a database readiness check).

## First use
1. Reveal the HIREAGENT_CLOUD_TOKEN from the service's Render Environment page (or rotate it there). Keep it secret; do not paste it into chats, GitHub, or screenshots.
2. Open the deployed .onrender.com URL and enter the key. It remains only in that browser tab's memory.
3. Review/Add job and Jobs use the authenticated cloud database. The original local PostgreSQL contents are NOT migrated. Resume facts and reminders remain per-browser in localStorage.

## Important limitations
- This is a single-user cloud pilot, not a hardened multi-tenant production service. No separate user accounts, rate limiter, audit log or automated backups.
- Render FREE PostgreSQL expires after 30 days and needs a migration/upgrade to avoid losing application records; prepare private exports before expiration.
- Local Vite middleware, private llama.cpp AI, 08:15 daily briefing scheduler and Vite-only public-feed routes cannot execute in a compiled static frontend; these sections may report unavailable. The separate ChatGPT 8 AM daily report remains separate.
- Backend's 08:00 Greenhouse scan runs only while the free web instance is awake; it should not be relied on for scheduled execution.
- Google OAuth origins need manual configuration for this new cloud domain. No Google credentials are included.
- The Chrome/Firefox extension exact-origin flow must be reviewed separately on the new domain.
- Public web authentication is deliberately fail-closed without an owner access token. /api/health is public and reveals only status.
- Rotate the owner token promptly if compromised; application records remain private behind API authentication, and the site must always use HTTPS.
