---
paths:
  - "src/auth.ts"
  - "src/proxy.ts"
  - "src/constants/auth*.ts"
  - "src/app/auth/**"
  - "src/app/api/auth/**"
  - "src/app/**/demo/**"
  - "src/features/auth/**"
  - "src/features/auth-demo/**"
---

# Sign in: how the code works today

- **Two sign-in modes.** Normal mode uses Auth.js with Keycloak. When `AUTH_UI=nextjs`, sign in uses the demo screens under `/demo/...` and a demo cookie instead. Anyone can make a demo session, so demo mode is only for mock data. Do not add the demo screens to normal mode.
- **Route guard.** `src/proxy.ts` protects every page by default. Public pages are listed in `PUBLIC_PATHS` in `src/constants/auth.ts`. Only add a path there if signed-out people must open it. `ROUTE_GUARD_ENABLED = false` opens every page, so never commit that.
- **Roles.** Keycloak realm roles are uppercase (`USER`, `ADMIN`). Admins use `/admin`, and users are kept out of it.
- **Two Keycloak clients.** The user client is always needed. The admin client (`AUTH_KEYCLOAK_ADMIN_ID`) is optional, and without it admins use the normal sign in.
- **Secrets.** The variable names are in `.env.example`. Never read `.env.local`, and never print a secret or token.

## When sign in fails

`/api/auth/error?error=Configuration` is the Auth.js catch-all for a server-side problem, so it does not say what is wrong.

1. Ask for the `[auth][error]` line from the terminal running `npm run dev`.
2. Check that Keycloak is reachable: open `<issuer>/.well-known/openid-configuration`, and look at the content as well as the status. It must be JSON. An HTML page or a Cloudflare error means the sign-in server is not reachable, even if the status is 200.
3. Only then look at the client id, secret or code. A problem on the server cannot be fixed in this repo, so say who needs to fix it.
