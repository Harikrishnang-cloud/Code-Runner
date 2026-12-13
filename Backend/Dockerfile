FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY tsconfig.json ./
COPY Server.js ./
COPY src ./src

RUN mkdir -p /app/sandBox && chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=1729

EXPOSE 1729

CMD ["npm", "start"]
