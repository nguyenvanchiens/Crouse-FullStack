window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab03"] = {
    id: "lab03",
    phase: "p08",
    title: "GitHub Actions CI: lint, test, build, scan, push",
    level: "Trung cấp",
    minutes: 120,
    goal: "Mỗi PR phải qua lint, type-check, unit + integration test với Postgres thật; merge vào main thì build image, quét Trivy, đẩy lên GHCR.",
    steps: [
      {
        t: "Workflow CI",
        d: "Job `test` dùng service container Postgres. Job `image` chỉ chạy khi push lên main và phụ thuộc vào `test`. Mọi action đều được pin theo commit SHA, không theo tag (xem mục Lỗi hay gặp).",
        lang: "yaml", file: ".github/workflows/ci.yml",
        code: `name: CI
on:
  pull_request:
  push:
    branches: [main]

concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: true

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:18-alpine
        env:
          POSTGRES_USER: app
          POSTGRES_PASSWORD: app
          POSTGRES_DB: app_test
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U app"
          --health-interval 5s --health-retries 10
    env:
      DATABASE_URL: postgres://app:app@localhost:5432/app_test
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/setup-node@820762786026740c76f36085b0efc47a31fe5020 # v7.0.0
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npx prisma migrate deploy
      - run: npm test -- --coverage
      - uses: actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a # v7.0.1
        with:
          name: coverage
          path: coverage/

  image:
    if: github.event_name == 'push'
    needs: test
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    outputs:
      tag: \${{ steps.meta.outputs.version }}
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: docker/setup-buildx-action@f87e5991a6d7451dcb8d9637bfbc97413f497069 # v4.4.1
      - uses: docker/login-action@dbcb813823bdd20940b903addbd779551569679f # v4.6.0
        with:
          registry: ghcr.io
          username: \${{ github.actor }}
          password: \${{ secrets.GITHUB_TOKEN }}
      - id: meta
        uses: docker/metadata-action@dc802804100637a589fabce1cb79ff13a1411302 # v6.2.0
        with:
          images: ghcr.io/\${{ github.repository }}
          tags: type=sha,format=short,prefix=
      - name: Build (chưa push)
        uses: docker/build-push-action@c3c9e263c25d99ce0380d002d59b67737d91b0dc # v7.4.0
        with:
          context: .
          load: true
          tags: \${{ steps.meta.outputs.tags }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
      - name: Trivy scan
        uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0
        with:
          image-ref: \${{ steps.meta.outputs.tags }}
          severity: CRITICAL,HIGH
          exit-code: "1"
          ignore-unfixed: true
      - name: Push
        run: docker push \${{ steps.meta.outputs.tags }}`
      },
      {
        t: "Bật branch protection",
        d: "Settings → Branches → Add rule cho `main`: Require PR, Require status checks (chọn job `test`), Require linear history, không cho force push.",
        lang: "text", file: "GitHub Settings",
        code: `Branch name pattern: main
[x] Require a pull request before merging (1 approval)
[x] Require status checks to pass: test
[x] Require branches to be up to date
[x] Require linear history
[ ] Allow force pushes`
      }
    ],
    verify: ["PR có test fail thì không merge được", "Commit mới trên cùng PR tự huỷ run cũ (concurrency)", "Lần build thứ 2 nhanh hơn rõ rệt nhờ cache type=gha", "Image xuất hiện ở tab Packages với tag là SHA"],
    pitfalls: ["Dùng action theo tag (`@v7`, `@0.28.0`): tag có thể bị ghi đè. Ngày 19/3/2026, 76/77 tag của aquasecurity/trivy-action bị force-push thành mã độc đánh cắp secret. Hãy pin theo commit SHA (kèm comment ghi version) và bật Dependabot để cập nhật SHA. Lưu ý pin SHA chỉ khoá đúng action đó: các commit trivy-action trước 4/2025 bên trong vẫn gọi setup-trivy theo tag nên vẫn bị nhiễm, vì vậy hãy dùng bản mới (v0.36.0 như trên) và rà cả action con", "Cấp `permissions: write-all`: phải cấp quyền tối thiểu cho từng job", "Push image trước khi scan", "Test phụ thuộc thứ tự chạy, dữ liệu dùng chung giữa các test"]
  };
