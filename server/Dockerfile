FROM node:18-alpine
WORKDIR /app
COPY package*.json ./package.json
COPY ./ ./
RUN npm install --omit=dev
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
