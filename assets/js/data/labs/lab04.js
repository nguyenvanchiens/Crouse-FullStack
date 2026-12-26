window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab04"] = {
    id: "lab04",
    phase: "p08",
    title: "CD: staging tự động, production có duyệt, OIDC AWS & rollback",
    level: "Nâng cao",
    minutes: 150,
    goal: "Sau khi CI thành công: tự deploy staging, chạy smoke test, chờ người duyệt, deploy production; smoke test lỗi thì tự rollback. Không lưu AWS key trong GitHub.",
    steps: [
      {
        t: "Tạo IAM Role cho GitHub OIDC (Terraform)",
        d: "Trust policy chỉ cho phép repo và environment cụ thể assume role.",
        lang: "hcl", file: "infra/github-oidc.tf",
        code: `resource "aws_iam_openid_connect_provider" "github" {
  url             = "https://token.actions.githubusercontent.com"
  client_id_list  = ["sts.amazonaws.com"]
}

data "aws_iam_policy_document" "trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringLike"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:my-org/task-api:environment:*"]
    }
  }
}

resource "aws_iam_role" "deploy" {
  name               = "github-deploy-task-api"
  assume_role_policy = data.aws_iam_policy_document.trust.json
}`
      },
      {
        t: "Reusable workflow deploy",
        d: "Một workflow deploy dùng chung cho mọi môi trường; chỉ khác tham số environment.",
        lang: "yaml", file: ".github/workflows/deploy.yml",
        code: `name: Deploy
on:
  workflow_call:
    inputs:
      environment: { type: string, required: true }
      image_tag:   { type: string, required: true }

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: \${{ inputs.environment }}
    permissions:
      id-token: write   # bắt buộc cho OIDC
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: aws-actions/configure-aws-credentials@e1253824e5c10ff9df46874f81ed3ec929e19cfd # v6.3.0
        with:
          role-to-assume: \${{ vars.AWS_DEPLOY_ROLE_ARN }}
          aws-region: ap-southeast-1

      - name: Chạy migration (ECS one-off task)
        run: ./scripts/run-migration.sh "\${{ inputs.image_tag }}"

      - name: Lưu task definition hiện tại để rollback
        id: prev
        run: |
          PREV=$(aws ecs describe-services --cluster \${{ vars.ECS_CLUSTER }} \\
            --services task-api --query 'services[0].taskDefinition' --output text)
          echo "task_def=$PREV" >> "$GITHUB_OUTPUT"

      - name: Deploy image mới
        run: ./scripts/ecs-deploy.sh "ghcr.io/\${{ github.repository }}:\${{ inputs.image_tag }}"

      - name: Smoke test
        run: ./scripts/smoke.sh "\${{ vars.BASE_URL }}"

      - name: Rollback nếu thất bại
        if: failure() && steps.prev.outputs.task_def != ''
        run: |
          aws ecs update-service --cluster \${{ vars.ECS_CLUSTER }} \\
            --service task-api --task-definition \${{ steps.prev.outputs.task_def }}
          aws ecs wait services-stable --cluster \${{ vars.ECS_CLUSTER }} --services task-api`
      },
      {
        t: "Nối CI → staging → production",
        d: "Thêm vào cuối ci.yml. Environment `production` được cấu hình Required reviewers trong Settings → Environments.",
        lang: "yaml", file: ".github/workflows/ci.yml (thêm)",
        code: `  deploy-staging:
    needs: image
    uses: ./.github/workflows/deploy.yml
    with:
      environment: staging
      image_tag: \${{ needs.image.outputs.tag }}
    secrets: inherit

  deploy-production:
    needs: [image, deploy-staging]
    uses: ./.github/workflows/deploy.yml
    with:
      environment: production
      image_tag: \${{ needs.image.outputs.tag }}
    secrets: inherit`
      },
      {
        t: "Smoke test script",
        d: "Kiểm tra nhanh các endpoint then chốt, có retry để chờ service ổn định.",
        lang: "bash", file: "scripts/smoke.sh",
        code: `#!/usr/bin/env bash
set -euo pipefail
BASE="$1"
for i in {1..10}; do
  if curl -fsS "$BASE/health" | grep -q '"status":"ok"'; then break; fi
  echo "chờ service... ($i)"; sleep 6
  [ "$i" -eq 10 ] && exit 1
done
curl -fsS -o /dev/null -w "%{http_code}\\n" "$BASE/v1/projects?limit=1" | grep -q 200
echo "Smoke test OK"`
      }
    ],
    verify: ["Trong repo không có AWS_ACCESS_KEY_ID", "Production chờ người duyệt, hiển thị nút Review deployments", "Cố tình làm /health trả 500 → pipeline tự rollback về task definition cũ", "Cùng một image SHA chạy ở cả staging và production"],
    pitfalls: ["Trust policy dùng `repo:org/*` quá rộng", "Migration phá vỡ tương thích với code cũ nên rollback code thì lỗi (dùng expand–contract)", "Build lại image cho production thay vì dùng lại image đã test", "Repo private trên gói GitHub Free/Pro/Team không dùng được Required reviewers và wait timer cho environment (gói Free còn không có environment secrets cho repo private). Khi đó hãy làm lab trên repo public, hoặc thay bước duyệt bằng job production chỉ chạy qua `workflow_dispatch` do người có quyền bấm"]
  };
