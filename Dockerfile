# Node 24 LTS on Alpine, pinned by digest (Dependabot's docker ecosystem bumps tag and digest together).
FROM node:26-alpine@sha256:454d0b047f8c94058fee4e5c4c05c6ff84eb61989321c334cbb6f343f295a9eb

ENV NODE_ENV=production
WORKDIR /app

# Production dependencies only; lifecycle scripts stay disabled (see .npmrc).
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev

COPY src ./src

# Same port as the default of the `PORT` setting; override both together.
ENV PORT=8080
EXPOSE 8080

USER node
CMD ["node", "src/server.js"]
