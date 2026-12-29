# Multi-stage Dockerfile for Cow Monitoring IOC Dashboard
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Lightweight Node server with SPA fallback, HTTP 206 Range, SSE sync hub & API proxy
FROM node:20-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5174
ENV HOST=0.0.0.0

COPY --from=builder /app/dist ./dist
COPY server.mjs ./server.mjs

EXPOSE 5174

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5174/api/health || exit 1

CMD ["node", "server.mjs"]
