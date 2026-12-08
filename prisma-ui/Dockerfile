FROM node:25-alpine AS build
# RUN mkdir -p /home/node/app/node_modules && chown -R node:node /home/node/app

ARG TARGET_ENVIRONMENTS
# Optional override of the API base URL baked into the bundle. By default the
# URL comes from `.env.${TARGET_ENVIRONMENTS}` (e.g. `.env.research` ->
# http://localhost:7075/). A build that runs the API on another host port
# (several isolated stacks side by side) passes
# `--build-arg VITE_APP_PRISMA_API_URL=http://localhost:<port>/`. Vite gives a
# variable already present in the environment precedence over the .env files,
# so the value only has to be exported before `npm run build`. An empty value
# is unset again below, otherwise it would override the .env file with "".
ARG VITE_APP_PRISMA_API_URL=

RUN mkdir -p /home/node/app/node_modules \
    && chown -R node:node /home/node/app
WORKDIR /home/node/app
COPY package*.json ./

# Exclude the devDependencies of your project
RUN npm ci

COPY . .
# Here you export the build secrets so you can use them in your application. It is important to run "npm run build" in the same run command 
RUN if [ -z "${VITE_APP_PRISMA_API_URL}" ]; then unset VITE_APP_PRISMA_API_URL; fi \
    && npm run build:${TARGET_ENVIRONMENTS}

FROM node:25-alpine AS deployment

RUN deluser --remove-home node \
    && addgroup -S node -g 1001 \
    && adduser -S -G node -u 1001 node

WORKDIR /home/node/app

COPY deployment .
RUN npm install

COPY --from=build /home/node/app/dist ./dist
RUN chown -R node:node /home/node/app/*
RUN chmod -R 755 /home/node/app/*

USER 1001
EXPOSE 3000

CMD ["node","app.js"]