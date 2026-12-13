FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src src
COPY public public
COPY local local
COPY index.html tsconfig*.json vite.config.ts ./
RUN npm run build && node --import tsx local/seed.ts > /tmp/foods.json
FROM python:3.12-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/local ./local
COPY --from=build /tmp/foods.json ./seed.json
RUN python local/server.py seed < seed.json && rm seed.json
RUN mkdir -p /data && chown 65534:65534 /data
ENV CHAIN_DB=/data/workspace.sqlite
USER 65534
ENV PREVIEW_BIND=0.0.0.0
EXPOSE 4190
CMD ["python","local/server.py"]
