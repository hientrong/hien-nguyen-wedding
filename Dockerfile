# Stage 1: Build Vite React + TypeScript bundle
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package manifests first to leverage Docker layer caching
COPY package*.json ./

# Install dependencies (resolves Alpine musl native optional packages cleanly)
RUN npm install --no-audit --no-fund

# Copy project source and build production static bundle
COPY . .
RUN npm run build

# Stage 2: Serve static files via lightweight Nginx
FROM nginx:alpine AS runner

# Remove default Nginx configuration and copy custom SPA config
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled production assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
