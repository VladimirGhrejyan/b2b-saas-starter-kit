ARG NODE_VERSION=26.15.0

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY infra/docker/nginx/gateway.conf /etc/nginx/conf.d/default.conf
