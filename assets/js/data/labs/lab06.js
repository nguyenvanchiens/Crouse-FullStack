window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab06"] = {
    id: "lab06",
    phase: "p10",
    title: "Kubernetes: Deployment, Service, Gateway API, HPA",
    level: "Trung cấp",
    minutes: 120,
    goal: "Chạy API trên cluster kind với probes, resource limits, cấu hình tách biệt, Gateway API và autoscaling.",
    steps: [
      {
        t: "Tạo cluster local",
        d: "kind chạy Kubernetes bên trong Docker. Cài Envoy Gateway (một bản cài đặt Gateway API) và metrics-server. Không dùng ingress-nginx nữa vì dự án này đã ngừng bảo trì từ tháng 3/2026.",
        lang: "bash", file: "terminal",
        code: `kind create cluster --name lab
# Gateway API controller (Envoy Gateway), chart đã kèm CRD của Gateway API
helm install eg oci://docker.io/envoyproxy/gateway-helm --version v1.9.1 \\
  -n envoy-gateway-system --create-namespace
kubectl wait --timeout=5m -n envoy-gateway-system deployment/envoy-gateway --for=condition=Available
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
# kind cần thêm cờ --kubelet-insecure-tls cho metrics-server
kubectl patch deploy metrics-server -n kube-system --type=json \\
  -p='[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'`
      },
      {
        t: "Manifest ứng dụng",
        d: "readiness quyết định khi nào Pod nhận traffic; liveness quyết định khi nào restart; startup bảo vệ quá trình khởi động chậm.",
        lang: "yaml", file: "k8s/api.yaml",
        code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: task-api
  labels: { app: task-api }
spec:
  replicas: 2
  strategy:
    rollingUpdate: { maxUnavailable: 0, maxSurge: 1 }
  selector:
    matchLabels: { app: task-api }
  template:
    metadata:
      labels: { app: task-api }
    spec:
      terminationGracePeriodSeconds: 30
      securityContext: { runAsNonRoot: true, runAsUser: 1000 }
      containers:
        - name: api
          image: ghcr.io/my-org/task-api:3f9c2ab
          ports: [{ containerPort: 3000 }]
          envFrom:
            - configMapRef: { name: task-api-config }
            - secretRef:    { name: task-api-secret }
          resources:
            requests: { cpu: 100m, memory: 128Mi }
            limits:   { memory: 256Mi }
          startupProbe:
            httpGet: { path: /health, port: 3000 }
            failureThreshold: 30
            periodSeconds: 2
          readinessProbe:
            httpGet: { path: /health/ready, port: 3000 }
            periodSeconds: 5
          livenessProbe:
            httpGet: { path: /health, port: 3000 }
            periodSeconds: 10
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
---
apiVersion: v1
kind: Service
metadata: { name: task-api }
spec:
  selector: { app: task-api }
  ports: [{ port: 80, targetPort: 3000 }]
---
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata: { name: eg }
spec:
  controllerName: gateway.envoyproxy.io/gatewayclass-controller
---
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata: { name: web }
spec:
  gatewayClassName: eg
  listeners:
    - { name: http, protocol: HTTP, port: 80 }
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: task-api }
spec:
  parentRefs: [{ name: web }]
  hostnames: ["api.localtest.me"]
  rules:
    - matches: [{ path: { type: PathPrefix, value: / } }]
      backendRefs: [{ name: task-api, port: 80 }]
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: task-api }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: task-api }
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } }`
      },
      {
        t: "Deploy, quan sát, rollback",
        d: "Các lệnh debug quan trọng nhất.",
        lang: "bash", file: "terminal",
        code: `kubectl create configmap task-api-config --from-literal=LOG_LEVEL=info
kubectl create secret generic task-api-secret --from-literal=DATABASE_URL=postgres://...
kubectl apply -f k8s/api.yaml
kubectl rollout status deploy/task-api
kubectl get pods -o wide
kubectl describe pod <tên-pod>      # xem Events khi lỗi
kubectl logs -f deploy/task-api
kubectl get gateway web             # PROGRAMMED phải là True
# Truy cập qua Envoy (kind không có LoadBalancer nên dùng port-forward)
SVC=$(kubectl get svc -n envoy-gateway-system \\
  -l gateway.envoyproxy.io/owning-gateway-name=web -o jsonpath='{.items[0].metadata.name}')
kubectl -n envoy-gateway-system port-forward svc/$SVC 8888:80 &
curl -H "Host: api.localtest.me" http://localhost:8888/health
kubectl get hpa -w                  # quan sát khi chạy k6
kubectl rollout history deploy/task-api
kubectl rollout undo deploy/task-api`
      }
    ],
    verify: ["Chạy k6 trong lúc `kubectl set image` mà không có request lỗi", "HPA tăng replica khi CPU > 70%", "Pod bị OOMKilled khi vượt 256Mi (thử bằng endpoint gây leak)"],
    pitfalls: ["Liveness gọi tới DB: khi DB chậm, mọi Pod bị restart cùng lúc", "Không đặt requests nên HPA không tính được % CPU", "Dùng tag `latest` nên rollout không có gì thay đổi", "Làm theo hướng dẫn cũ dùng ingress-nginx: dự án đã ngừng bảo trì từ 3/2026, không còn bản vá bảo mật"]
  };
