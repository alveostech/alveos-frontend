# syntax=docker/dockerfile:1

FROM node:24-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS dev
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY . .

EXPOSE 3000

# -H 0.0.0.0 so the dev server is reachable from outside the container.
CMD [ "npm", "run", "dev", "--", "-H", "0.0.0.0" ]
