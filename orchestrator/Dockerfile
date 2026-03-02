FROM docker.io/library/node:20-alpine AS base

WORKDIR /app

COPY package.json tsconfig.json ./
COPY src ./src

# Install devDeps for TypeScript build, then prune.
RUN npm install && npm run build && npm prune --omit=dev

FROM docker.io/library/node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/dist ./dist

EXPOSE 3001
CMD ["node", "dist/index.js"]

