FROM oven/bun:1.5 AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM deps AS build
COPY . .
RUN bun run env:codegen && bun run db:emit && bun run build

FROM oven/bun:1.5 AS runtime
WORKDIR /app
ENV APP_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY --from=build /app/.env.schema ./.env.schema
RUN mkdir -p /app/data
EXPOSE 3000
CMD ["varlock", "run", "--", "bun", "dist/server/server.js"]