window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab08"] = {
    id: "lab08",
    phase: "p08",
    title: "Cùng pipeline đó trên GitLab CI",
    level: "Trung cấp",
    minutes: 60,
    goal: "Hiểu rằng các khái niệm CI/CD giống nhau giữa các công cụ: stage, job, service, artifact, environment, duyệt tay.",
    steps: [
      {
        t: ".gitlab-ci.yml",
        d: "`when: manual` cùng environment protected tương đương với required reviewers của GitHub.",
        lang: "yaml", file: ".gitlab-ci.yml",
        code: `stages: [test, build, deploy]

variables:
  IMAGE: $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA

test:
  stage: test
  image: node:24-alpine
  services:
    - name: postgres:18-alpine
      alias: db
  variables:
    POSTGRES_USER: app
    POSTGRES_PASSWORD: app
    POSTGRES_DB: app_test
    DATABASE_URL: postgres://app:app@db:5432/app_test
  cache:
    key: { files: [package-lock.json] }
    paths: [.npm/]
  script:
    - npm ci --cache .npm
    - npm run lint
    - npx prisma migrate deploy
    - npm test
  artifacts:
    reports:
      junit: reports/junit.xml

build:
  stage: build
  image: docker:29
  services: [docker:29-dind]
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  script:
    - docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $CI_REGISTRY
    - docker build -t $IMAGE .
    - docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy:0.74.0 image --exit-code 1 --severity CRITICAL $IMAGE
    - docker push $IMAGE

deploy_staging:
  stage: deploy
  environment: { name: staging, url: https://staging.example.com }
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
  script: ./scripts/deploy.sh staging $IMAGE

deploy_production:
  stage: deploy
  needs: [deploy_staging]
  environment: { name: production, url: https://example.com }
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
      when: manual
  script: ./scripts/deploy.sh production $IMAGE`
      }
    ],
    verify: ["Pipeline hiển thị 3 stage; deploy_production có nút chạy tay", "Test report hiển thị trong Merge Request"],
    pitfalls: ["Docker-in-Docker cần runner privileged; có thể dùng Kaniko hoặc Buildah thay thế"]
  };
