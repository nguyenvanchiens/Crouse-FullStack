window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab01"] = {
    id: "lab01",
    phase: "p07",
    title: "Dockerfile multi-stage cho NestJS",
    level: "Cơ bản",
    minutes: 60,
    goal: "Đóng gói API Node/NestJS thành image < 150MB, chạy user non-root, có healthcheck, build cache tối ưu.",
    steps: [
      {
        t: "Tạo .dockerignore",
        d: "Loại bỏ những thứ không cần trong build context để build nhanh hơn và không lộ secret.",
        lang: "text", file: ".dockerignore",
        code: `node_modules
dist
.git
.env*
coverage
*.log
Dockerfile*
docker-compose*`
      },
      {
        t: "Viết Dockerfile 3 stage",
        d: "Stage deps cài dependency (được cache), stage build biên dịch TypeScript, stage runtime chỉ chứa production dependency + dist.",
        lang: "dockerfile", file: "Dockerfile",
        code: `# syntax=docker/dockerfile:1.7
ARG NODE_VERSION=24

FROM node:\${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

FROM deps AS build
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:\${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache tini
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --retries=3 \\
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]`
      },
      {
        t: "Build & kiểm tra",
        d: "Tag theo git SHA ngắn. Dùng `docker image ls` xem kích thước, `docker run` kiểm tra health.",
        lang: "bash", file: "terminal",
        code: `TAG=$(git rev-parse --short HEAD)
docker build -t task-api:$TAG .
docker image ls task-api
docker run -d --name api -p 3000:3000 -e DATABASE_URL=postgres://... task-api:$TAG
docker ps          # cột STATUS phải hiện (healthy)
docker exec api whoami   # => node (không phải root)`
      }
    ],
    verify: ["Image < 150MB", "`whoami` trả về node", "Sửa 1 file .ts rồi build lại: bước npm ci được lấy từ cache (CACHED)", "`docker stop api` dừng trong < 2 giây (tín hiệu SIGTERM được xử lý)"],
    pitfalls: ["COPY . . trước npm ci làm mất cache mỗi lần sửa code", "Dùng CMD dạng shell (`CMD npm start`) khiến SIGTERM không tới được Node", "Để lọt file .env vào image"]
  };
