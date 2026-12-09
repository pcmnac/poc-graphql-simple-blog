# Node 24 LTS on Alpine, pinned by digest (Dependabot's docker ecosystem bumps tag and digest together).
FROM node:24-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54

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
