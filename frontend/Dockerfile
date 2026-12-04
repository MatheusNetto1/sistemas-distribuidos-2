FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html vite.config.js ./
COPY src ./src

EXPOSE 5173

# Servidor de desenvolvimento do Vite (o navegador acessa a porta publicada).
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
