# CampusFind security operations

The application includes password hashing and length checks, cookie sessions, role and ownership checks, input validation and MongoDB operator sanitization, Helmet headers, exact CORS and cookie-authenticated origin checks, request throttling, MFA with one-use recovery codes, request IDs, and JSON security events. Admin APIs require an active administrator session. Administrators who enroll MFA must use it at sign-in. These are application controls; the hosting, DNS, database and monitoring controls below still need to be configured for each deployment.

## Before deployment

1. Store secrets in the hosting provider's secret manager. Never commit `.env` files. Rotate any credentials that were pasted into chat, tickets, screenshots, or source control. Use separate random values for `JWT_SECRET` and `MFA_ENCRYPTION_KEY` (at least 32 characters); back up the MFA key securely because losing it makes enrolled authenticator secrets unreadable.
2. Set `NODE_ENV=production`, `PUBLIC_API_URL` to the canonical HTTPS API origin, `CORS_ORIGINS` to the exact HTTPS origins for the student and admin apps, `CLIENT_URL`, and the real university email domains. The API refuses production startup without the MFA key or HTTPS public URL.
3. Terminate TLS at the hosting edge, enable automatic HTTP-to-HTTPS redirects there, and verify the platform's proxy topology before changing Express `trust proxy`. Use HSTS only after HTTPS works for every subdomain covered by the policy.
4. Put the public site behind a managed WAF/CDN (for example, Cloudflare or the hosting provider's WAF). Enable managed common-exploit rules, bot controls, upload/request-size limits, and edge rate limits for login and upload paths. Test rules in monitoring mode first to avoid blocking normal uploads.
5. Enable the hosting provider's DDoS protection and configure alerting/traffic limits. The Express rate limiter is an application safeguard, not a substitute for distributed edge protection. For multiple backend instances, configure a shared rate-limit store so requests cannot evade limits by reaching another instance.
6. In MongoDB Atlas, allow only the backend's fixed egress IPs, use a dedicated least-privilege database user, TLS, and encrypted storage. Avoid `0.0.0.0/0` except a brief controlled diagnostic; remove it afterward.
7. Enable encrypted automated Atlas backups/snapshots and point-in-time recovery if available on the selected plan. Define a retention period and recovery point/time objectives with the service owner. Restrict restore permissions separately from app credentials.
8. Configure an email sender (`smtp` or `resend`) and verify its sender domain. Production rejects the console email provider. Configure `FRONTEND_URL` to the public HTTPS frontend; the console provider redacts link tokens from local logs.
9. If using account risk review, configure an Anthropic key and model only after the campus approves the data flow. The service sends the email local part/domain, display name, and same-IP account count; it never sends the raw IP, password, token, or account ID. Without an API key or on any AI failure, the account is sent to the manual review queue. The AI daily call budget is stored in MongoDB and shared between backend instances.

## MFA and account recovery

- MFA is optional for students and administrators. Any account with MFA enabled must present an authenticator or one-use recovery code at sign-in.
- Save recovery codes offline in a private password manager. Each code works once; regenerating codes invalidates the old set.
- If an authenticator is lost, use a recovery code with the password to disable MFA or replace recovery codes. If all recovery codes are lost, an administrator can use `POST /api/v1/admin/users/:id/reset-mfa` after verifying the student's identity out of band. The student should sign in, enroll a new authenticator, and save the new recovery codes.

## Logs and incident response

- The API emits one JSON event per line to stdout with a request ID and a pseudonymized client IP. Collect stdout centrally, restrict access, encrypt it, and set retention appropriate to campus policy. Do not log passwords, cookies, MFA codes, recovery codes, or raw IP addresses.
- Alert on repeated `auth.login.failed`, `auth.mfa.failed`, `http.rate_limited`, unexpected 5xx events, and admin audit-log activity. Correlate reports with `X-Request-Id`.
- On suspected credential exposure: disable/rotate the affected credentials, invalidate sessions by rotating `JWT_SECRET`, review audit and provider logs, and notify the responsible campus security contact.
- On suspected data loss: pause writes if needed, restore a snapshot to an isolated environment, verify records and uploads, then perform a documented production restore. Run restore drills periodically and record the result.

## Release checklist

- Confirm HTTPS redirect, secure HttpOnly cookie, allowed-origin behavior, role/ownership restrictions, rate limits, MFA enrollment and recovery, and upload validation in the deployed environment.
- Confirm WAF/DDoS dashboard is active, backup completion is recent, restore permissions work, and alerts reach an owner.
- Review dependency alerts and apply security updates through the normal release process.
PSnpm run devp\scan-based-campus-find\frontend> 

> frontend@0.0.0 dev
> vite

error when starting dev server:
  Plugin: vite:command-lock
  Error: Found another Vite dev process for this project at http://127.0.0.1:5173/ (PID 8444).
  Pass --bypass-lock to bypass this check.
      at scanCommandLocks (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:741:9)
      at async Object.publish (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:808:4)
      at async BasicMinimalPluginContext.configureServer (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:852:3)
      at async applyMiddlewares (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/chunks/node.js:26114:84)
      at async _createServer (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/chunks/node.js:26026:3)
      at async CAC.<anonymous> (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:965:18) {
    plugin: 'vite:command-lock',
    hook: 'configureServer'
  }
PS C:\Users\hp\scan-based-campus-find\frontend> ^C
PS C:\Users\hp\scan-based-campus-find\frontend> npm run dev

> frontend@0.0.0 dev
> vite

error when starting dev server:
  Plugin: vite:command-lock
  Error: Found another Vite dev process for this project at http://127.0.0.1:5173/ (PID 8444).
  Pass --bypass-lock to bypass this check.
      at scanCommandLocks (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:741:9)
      at async Object.publish (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:808:4)
      at async BasicMinimalPluginContext.configureServer (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:852:3)
      at async applyMiddlewares (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/chunks/node.js:26114:84)
      at async _createServer (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/chunks/node.js:26026:3)
      at async CAC.<anonymous> (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:965:18) {
    plugin: 'vite:command-lock',
    hook: 'configureServer'
  }
PS C:\Users\hp\scan-based-campus-find\frontend> npm run dev

> frontend@0.0.0 dev
> vite

error when starting dev server:
  Plugin: vite:command-lock
  Error: Found another Vite dev process for this project at http://127.0.0.1:5173/ (PID 8444).
  Pass --bypass-lock to bypass this check.
      at scanCommandLocks (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:741:9)
      at async Object.publish (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:808:4)
      at async BasicMinimalPluginContext.configureServer (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:852:3)
      at async applyMiddlewares (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/chunks/node.js:26114:84)
      at async _createServer (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/chunks/node.js:26026:3)
      at async CAC.<anonymous> (file:///C:/Users/hp/scan-based-campus-find/frontend/node_modules/vite/dist/node/cli.js:965:18) {
    plugin: 'vite:command-lock',
    hook: 'configureServer'
  }
PS C:\Users\hp\scan-based-campus-find\frontend> 
