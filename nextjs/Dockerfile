# ======================
# Builder Stage
# ======================
FROM oven/bun:1.3.9-alpine AS builder

WORKDIR /app

# Install build dependencies (needed for native modules like prisma)
RUN apk add --no-cache libc6-compat openssl

# Copy package files for dependency installation
COPY package.json bun.lock ./

# Install dependencies using bun install (frozen-lockfile equivalent is --frozen-lockfile)
RUN bun install --frozen-lockfile

# Copy source code
COPY . .

# Set build environment
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Generate Prisma client from schema
RUN bunx prisma generate --schema ./prisma/schema.prisma

# Build Next.js (standalone + copy public & static for Docker runner)
RUN bun run build:docker

# ======================
# Production Stage
# ======================
FROM oven/bun:1.3.9-alpine AS runner

WORKDIR /app

# Install only essential runtime dependencies
RUN apk add --no-cache libc6-compat openssl

# Create non-root user
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Copy built Next.js standalone output (includes minimal node_modules)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Copy only the Prisma CLIENT (generated engine), not the full CLI
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma

# Copy prisma schema (needed for Prisma client at runtime)
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma

USER nextjs

EXPOSE 3000

ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

# Healthcheck using bun
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD bun -e "require('http').get('http://localhost:3000', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Run Next.js standalone server using bun
CMD ["bun", "server.js"]
