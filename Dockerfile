# vim:set ft=dockerfile:
FROM node:22-alpine
WORKDIR /app
COPY ./package*.json ./
COPY .env .env
COPY node_modules node_modules
COPY src src

#ENV NODE_ENV=production

EXPOSE 3000

CMD ["node", "src/index.js"]

