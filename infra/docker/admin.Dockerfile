ARG NODE_VERSION=26.15.0

FROM node:${NODE_VERSION}-bookworm-slim AS build
ARG CONFIG_OVERLAY=staging.yml
ARG VITE_BASE=/admin/
ENV NX_DAEMON=false
ENV HUSKY=0
ENV CI=true
ENV NODE_ENV=production
ENV CONFIG_OVERLAY=${CONFIG_OVERLAY}
ENV VITE_BASE=${VITE_BASE}
RUN npm install -g pnpm@12.29.0
WORKDIR /repo
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile
RUN pnpm nx build admin

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
COPY infra/docker/nginx/spa.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/admin/dist /usr/share/nginx/html
