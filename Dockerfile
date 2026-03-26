FROM node:20-alpine

RUN corepack enable && corepack prepare pnpm@10.17.1 --activate

WORKDIR /app

COPY package.json .
COPY pnpm-lock.yaml .

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm run build

EXPOSE 5174

CMD ["pnpm", "dlx", "serve", "-s", "dist", "-l", "5174"]
