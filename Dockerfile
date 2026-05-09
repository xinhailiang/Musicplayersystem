FROM node:24-alpine AS builder

WORKDIR /app

COPY frontend/package*.json ./frontend/
RUN cd frontend && npm config set registry https://registry.npmmirror.com && npm install

COPY frontend ./frontend
RUN cd frontend && npm run build

FROM node:24-alpine

WORKDIR /app

COPY backend/package*.json ./backend/
RUN cd backend && npm config set registry https://registry.npmmirror.com && npm install

COPY backend ./backend
COPY --from=builder /app/frontend/dist ./frontend/dist

RUN mkdir -p /app/db

EXPOSE 3000

CMD ["node", "-e", "const fs = require('fs'); if (!fs.existsSync('/app/db/data.db')) { require('./backend/init-db.js'); setTimeout(() => require('./backend/server.js'), 1000); } else { require('./backend/server.js'); }"]
