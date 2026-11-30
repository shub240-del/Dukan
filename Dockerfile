# DukaanLine AI - single-stage build that runs with no secret keys.
# Every live integration is off by default; the app serves its demo mode.
FROM node:22-bookworm-slim

WORKDIR /app

# Install dependencies first so Docker can cache this layer.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Copy the rest of the application source.
COPY . .

# Build the Next.js production bundle. No external service is contacted:
# every provider falls back to its mock when its env vars are unset.
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "run", "start"]
