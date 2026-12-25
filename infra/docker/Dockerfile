# =========================
# Stage 1: Base
# =========================
FROM ubuntu:22.04 AS base

ENV DEBIAN_FRONTEND=noninteractive
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    wget \
    gnupg \
    ca-certificates \
    build-essential \
    python3 \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install Node.js 22 LTS (sanitize-html/htmlparser2 need Node >= 22.12: ESM-only deps loaded via require)
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y nodejs

# Install pnpm globally
RUN corepack enable && corepack prepare pnpm@latest --activate

# Add non-root user
RUN groupadd -r appuser && useradd -r -g appuser -s /bin/bash -d /app appuser

# =========================
# Stage 2: Build (the build context is the repo root: the only lockfile is there)
# =========================
FROM base AS build

ENV HUSKY=0
WORKDIR /repo

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/backend/package.json apps/backend/
RUN pnpm install --frozen-lockfile --filter z-news-backend

COPY apps/backend apps/backend
RUN pnpm --filter z-news-backend build

# =========================
# Stage 3: Development
# =========================
FROM build AS development

# Install dev tools
RUN apt-get update && apt-get install -y \
    vim \
    nano \
    htop \
    procps \
    net-tools \
    && rm -rf /var/lib/apt/lists/*

# /app holds the backend alone, with all dependencies
RUN pnpm --filter z-news-backend deploy --legacy --ignore-scripts /app \
    && chown -R appuser:appuser /app
WORKDIR /app
USER appuser

EXPOSE 5000 9229

# Start in development mode
CMD ["pnpm", "run", "start:dev"]

# =========================
# Stage 4: Production dependencies
# =========================
FROM build AS production-files

RUN pnpm --filter z-news-backend deploy --legacy --prod --ignore-scripts /out \
    && rm -rf /out/src \
    && cp -r apps/backend/dist /out/dist

# =========================
# Stage 5: Production (API: `node dist/index.js`, AI worker: `node dist/worker.js`)
# =========================
FROM base AS production

ENV NODE_ENV=production
ENV HUSKY=0

COPY --from=production-files --chown=appuser:appuser /out /app
USER appuser

EXPOSE 5000

# Health check for container
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:5000/health || exit 1

# Start in production mode
CMD ["node", "dist/index.js"]
