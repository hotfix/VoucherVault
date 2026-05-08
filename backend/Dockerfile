FROM node:20-alpine AS builder
WORKDIR /app

RUN apk add --no-cache openssl libc6-compat

COPY package*.json ./
RUN npm install --no-audit --no-fund

COPY . .
RUN npx prisma generate

# Build durchführen mit Diagnose und tsc-Fallback
RUN echo "=== Starte TypeScript-Build ===" && \
    npm run build 2>&1 || true && \
    echo "=== Inhalt von dist/ nach npm run build ===" && \
    ls -la dist/ 2>/dev/null || echo "dist existiert nicht" && \
    if [ ! -f dist/main.js ]; then \
      echo "=== nest build hat main.js nicht erzeugt — fallback zu tsc ==="; \
      npx tsc -p tsconfig.json && \
      echo "=== Inhalt von dist/ nach tsc ===" && \
      ls -la dist/; \
    fi && \
    if [ ! -f dist/main.js ]; then \
      echo "FATAL: Auch tsc konnte main.js nicht erzeugen"; \
      exit 1; \
    fi

# ---------- Production Stage ----------
FROM node:20-alpine AS production
WORKDIR /app

RUN apk add --no-cache openssl libc6-compat

COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY prisma ./prisma

RUN ls -la /app/dist/main.js

EXPOSE 3001
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]
