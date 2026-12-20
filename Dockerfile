# Базовый образ Node.js 20 на компактном Alpine Linux
FROM node:20-alpine
WORKDIR /app

# Сначала зависимости: Docker кэширует этот слой, пока package-lock не меняется
COPY package*.json ./
RUN npm ci --omit=dev

# Исходники меняются чаще зависимостей — копируем их после npm ci
COPY --chown=node:node src ./src
ENV NODE_ENV=production PORT=3000
EXPOSE 3000

# В образе есть встроенный непривилегированный пользователь node
USER node
HEALTHCHECK --interval=15s --timeout=3s --retries=3 CMD node -e "fetch('http://127.0.0.1:3000/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]
