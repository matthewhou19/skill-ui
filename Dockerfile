# Stage 1: Build
FROM node:22-alpine AS build
WORKDIR /app

# Copy package files first for better layer caching
COPY package.json package-lock.json ./
COPY packages/server/package.json packages/server/
COPY packages/client/package.json packages/client/

RUN npm ci

# Copy source code
COPY packages/server/ packages/server/
COPY packages/client/ packages/client/

# Build client (Vite) and server (tsc)
RUN npm run build -w packages/client
RUN npm run build -w packages/server

# Stage 2: Production
FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/server/package.json packages/server/
COPY packages/client/package.json packages/client/

RUN npm ci --omit=dev

# Copy built server
COPY --from=build /app/packages/server/dist packages/server/dist/
# Copy built client
COPY --from=build /app/packages/client/dist packages/client/dist/

EXPOSE 3001

CMD ["node", "packages/server/dist/index.js"]
