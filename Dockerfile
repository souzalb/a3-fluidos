FROM node:24-bookworm-slim AS build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8000
COPY --from=build /app/frontend/dist ./frontend/dist
COPY server ./server
USER node
EXPOSE 8000
CMD ["node", "server/static.mjs"]
