# Build the browser bundle separately; Express serves it at runtime.
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY migrations ./migrations
COPY scripts ./scripts
COPY --from=build /app/dist ./dist
RUN test -f /app/dist/index.html
USER node
EXPOSE 3001
CMD ["node", "server/index.js"]
