FROM docker.io/library/node:20-alpine AS base

WORKDIR /app

COPY package.json tsconfig.json next.config.mjs postcss.config.mjs tailwind.config.ts ./
COPY app ./app

# optional folders; don't fail if they don't exist
RUN mkdir -p public

RUN npm install && npm run build && npm prune --omit=dev

FROM docker.io/library/node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/.next ./.next
COPY --from=base /app/package.json ./package.json
COPY --from=base /app/public ./public

EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3000"]

