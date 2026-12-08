FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y \
    build-essential \
    libpng-dev \
    imagemagick \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY . .

RUN npm init -y && npm install express multer

EXPOSE 3000
CMD ["node", "server.js"]
