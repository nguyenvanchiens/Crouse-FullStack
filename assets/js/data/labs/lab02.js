window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab02"] = {
    id: "lab02",
    phase: "p07",
    title: "Docker Compose cho môi trường dev",
    level: "Cơ bản",
    minutes: 45,
    goal: "Một lệnh dựng toàn bộ API + worker + Postgres + Redis, có healthcheck và chạy migration tự động.",
    steps: [
      {
        t: "compose.yaml",
        d: "depends_on với condition service_healthy giúp API chỉ khởi động khi DB thực sự sẵn sàng.",
        lang: "yaml", file: "compose.yaml",
        code: `services:
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    ports: ["5432:5432"]
    # Postgres 18+ đổi VOLUME từ /var/lib/postgresql/data sang /var/lib/postgresql
    volumes: [pgdata:/var/lib/postgresql]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s
      retries: 10

  redis:
    image: redis:8-alpine
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s

  migrate:
    build: .
    command: ["npx", "prisma", "migrate", "deploy"]
    env_file: .env
    depends_on:
      db: { condition: service_healthy }

  api:
    build: { context: ., target: build }
    command: npm run start:dev
    env_file: .env
    ports: ["3000:3000"]
    volumes: ["./src:/app/src"]
    depends_on:
      migrate: { condition: service_completed_successfully }
      redis: { condition: service_healthy }

  worker:
    build: .
    command: ["node", "dist/worker.js"]
    env_file: .env
    depends_on:
      migrate: { condition: service_completed_successfully }

volumes:
  pgdata:`
      },
      {
        t: "Chạy & debug",
        d: "Các lệnh bạn sẽ dùng hằng ngày.",
        lang: "bash", file: "terminal",
        code: `docker compose up -d --build
docker compose ps
docker compose logs -f api
docker compose exec db psql -U app -c '\\dt'
docker compose down        # giữ dữ liệu
docker compose down -v     # xoá cả volume`
      }
    ],
    verify: ["`docker compose up` từ repo mới clone là chạy được", "API gọi DB bằng hostname `db` (DNS nội bộ của compose)"],
    pitfalls: ["Dùng localhost trong DATABASE_URL bên trong container (phải dùng tên service)", "Quên healthcheck nên API khởi động trước khi DB sẵn sàng"]
  };
