# RAG Studio web UI (Next.js). Copy this file to the ROOT of ragstudio-web-ui as "Dockerfile" (branch develop).
# Needs output: "standalone" in next.config and a public/ folder.

# 1. Install dependencies
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2. Build the app
FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# 3. Run: only the standalone server, static files and public/
FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Auth.js: accept the host the request comes in on (needed outside Vercel)
ENV AUTH_TRUST_HOST=true

# Fixed ids, so Kubernetes runAsNonRoot can check the user is not root
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 nextjs -G nodejs

# npm, npx and corepack are only needed to build. Removing them from the runtime image removes
# their bundled libraries (e.g. tar, flagged CRITICAL by Trivy) and makes the image smaller.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

COPY --from=build --chown=1001:1001 /app/.next/standalone ./
COPY --from=build --chown=1001:1001 /app/.next/static ./.next/static
COPY --from=build --chown=1001:1001 /app/public ./public

USER 1001
EXPOSE 3000
CMD ["node", "server.js"]




# testing: docker build -t ragstudio-web-ui . && docker run -p 3000:3000 ragstudio-web-ui