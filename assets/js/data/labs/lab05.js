window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab05"] = {
    id: "lab05",
    phase: "p09",
    title: "Terraform: VPC + ECS Fargate + RDS",
    level: "Nâng cao",
    minutes: 180,
    goal: "Dựng hạ tầng production-like bằng code, remote state có khoá, và pipeline plan/apply.",
    steps: [
      {
        t: "Backend & provider",
        d: "State lưu trên S3 và khoá bằng S3 native lock (`use_lockfile`), tính năng chính thức từ Terraform 1.11 nên không cần DynamoDB nữa. Nhớ bật versioning cho bucket để khôi phục state khi cần.",
        lang: "hcl", file: "infra/envs/staging/main.tf",
        code: `terraform {
  required_version = ">= 1.11"
  backend "s3" {
    bucket       = "myorg-tfstate"
    key          = "task-api/staging.tfstate"
    region       = "ap-southeast-1"
    use_lockfile = true
    encrypt      = true
  }
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 6.0" }
  }
}

provider "aws" {
  region = "ap-southeast-1"
  default_tags { tags = { project = "task-api", env = "staging" } }
}

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 6.0"
  name    = "task-staging"
  cidr    = "10.0.0.0/16"
  azs             = ["ap-southeast-1a", "ap-southeast-1b"]
  public_subnets  = ["10.0.1.0/24", "10.0.2.0/24"]
  private_subnets = ["10.0.11.0/24", "10.0.12.0/24"]
  enable_nat_gateway = true
  single_nat_gateway = true   # tiết kiệm chi phí cho staging
}

module "db" {
  source         = "../../modules/rds-postgres"
  vpc_id         = module.vpc.vpc_id
  subnet_ids     = module.vpc.private_subnets
  instance_class = "db.t4g.micro"
  allowed_sg_ids = [module.app.service_sg_id]
}

module "app" {
  source          = "../../modules/ecs-service"
  vpc_id          = module.vpc.vpc_id
  public_subnets  = module.vpc.public_subnets
  private_subnets = module.vpc.private_subnets
  image           = var.image
  desired_count   = 2
  db_secret_arn   = module.db.secret_arn
}`
      },
      {
        t: "Pipeline Terraform",
        d: "PR thì chạy plan và comment kết quả; merge vào main thì apply qua environment có duyệt.",
        lang: "yaml", file: ".github/workflows/terraform.yml",
        code: `name: Terraform
on:
  pull_request:
    paths: ["infra/**"]
  push:
    branches: [main]
    paths: ["infra/**"]

jobs:
  plan:
    runs-on: ubuntu-latest
    permissions: { id-token: write, contents: read, pull-requests: write }
    defaults: { run: { working-directory: infra/envs/staging } }
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: hashicorp/setup-terraform@dfe3c3f87815947d99a8997f908cb6525fc44e9e # v4.0.1
      - uses: aws-actions/configure-aws-credentials@e1253824e5c10ff9df46874f81ed3ec929e19cfd # v6.3.0
        with:
          role-to-assume: \${{ vars.AWS_TF_ROLE_ARN }}
          aws-region: ap-southeast-1
      - run: terraform fmt -check -recursive
      - run: terraform init -input=false
      - run: terraform validate
      - uses: bridgecrewio/checkov-action@444c9db6fa75e2d9c19ebf1fde7322089be9009e # v12.3125.0
        with: { directory: infra, soft_fail: false }
      - run: terraform plan -input=false -out=tfplan
      - uses: actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a # v7.0.1
        with: { name: tfplan, path: infra/envs/staging/tfplan }

  apply:
    if: github.event_name == 'push'
    needs: plan
    runs-on: ubuntu-latest
    environment: infra-staging
    permissions: { id-token: write, contents: read }
    defaults: { run: { working-directory: infra/envs/staging } }
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: hashicorp/setup-terraform@dfe3c3f87815947d99a8997f908cb6525fc44e9e # v4.0.1
      - uses: aws-actions/configure-aws-credentials@e1253824e5c10ff9df46874f81ed3ec929e19cfd # v6.3.0
        with:
          role-to-assume: \${{ vars.AWS_TF_ROLE_ARN }}
          aws-region: ap-southeast-1
      - uses: actions/download-artifact@3e5f45b2cfb9172054b4087a40e8e0b5a5461e7c # v8.0.1
        with: { name: tfplan, path: infra/envs/staging }
      - run: terraform init -input=false
      - run: terraform apply -input=false tfplan`
      }
    ],
    verify: ["`terraform plan` lần 2 báo No changes", "RDS không có public IP, chỉ nhận kết nối từ security group của ECS", "Hai người chạy apply cùng lúc thì một người bị chặn bởi lock", "`terraform destroy` xoá sạch, hoá đơn không còn phát sinh"],
    pitfalls: ["Commit file .tfstate hoặc .tfvars chứa secret", "Mở security group 0.0.0.0/0 cho cổng 5432", "Quên NAT Gateway: tính phí theo giờ (khoảng 30–45 USD/tháng tuỳ region, chưa kể phí xử lý dữ liệu, xem aws.amazon.com/vpc/pricing). Hãy destroy khi không dùng"]
  };
