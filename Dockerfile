FROM node:22-bookworm-slim

WORKDIR /app

# Build tools for native SQLite driver (better-sqlite3)
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/app/data/smp_lms.db

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["npm", "start"]
