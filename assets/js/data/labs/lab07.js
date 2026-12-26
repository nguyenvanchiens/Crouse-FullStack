window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab07"] = {
    id: "lab07",
    phase: "p08",
    title: "GitOps với Argo CD",
    level: "Nâng cao",
    minutes: 120,
    goal: "CI không `kubectl apply` trực tiếp nữa. CI chỉ cập nhật tag image trong repo config, còn Argo CD tự đồng bộ cluster theo Git.",
    steps: [
      {
        t: "Cài Argo CD",
        d: "Cài vào namespace riêng và lấy mật khẩu admin ban đầu.",
        lang: "bash", file: "terminal",
        code: `kubectl create namespace argocd
kubectl apply -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d
kubectl -n argocd port-forward svc/argocd-server 8080:443`
      },
      {
        t: "Application trỏ vào repo config",
        d: "Repo `task-config` chứa Helm values cho từng môi trường. selfHeal hoàn tác thay đổi tay; prune xoá tài nguyên thừa.",
        lang: "yaml", file: "argocd/task-api-staging.yaml",
        code: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: task-api-staging
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/my-org/task-config.git
    targetRevision: main
    path: charts/task-api
    helm:
      valueFiles: [values-staging.yaml]
  destination:
    server: https://kubernetes.default.svc
    namespace: staging
  syncPolicy:
    automated: { prune: true, selfHeal: true }
    syncOptions: [CreateNamespace=true]`
      },
      {
        t: "CI cập nhật tag image",
        d: "Job cuối của CI trong repo app: sửa values-staging.yaml trong repo config và commit. Với production thì mở PR để có người duyệt.",
        lang: "yaml", file: ".github/workflows/ci.yml (job bump)",
        code: `  bump-staging:
    needs: image
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          repository: my-org/task-config
          token: \${{ secrets.CONFIG_REPO_TOKEN }}
      - name: Cập nhật tag
        run: |
          yq -i '.image.tag = "\${{ needs.image.outputs.tag }}"' charts/task-api/values-staging.yaml
          git config user.name "ci-bot"
          git config user.email "ci-bot@users.noreply.github.com"
          git commit -am "chore(staging): task-api \${{ needs.image.outputs.tag }}"
          git push`
      }
    ],
    verify: ["Merge vào main → vài phút sau Argo CD hiển thị Synced/Healthy với tag mới", "Thử `kubectl scale` tay → Argo CD tự đưa về số replica trong Git", "Rollback = `git revert` commit bump"],
    pitfalls: ["Để secret dạng plain trong repo config (dùng Sealed Secrets hoặc External Secrets)", "Dùng PAT quyền quá rộng; nên dùng GitHub App hoặc deploy key chỉ cho repo config"]
  };
