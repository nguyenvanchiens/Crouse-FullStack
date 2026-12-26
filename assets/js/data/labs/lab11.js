window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab11"] = {
    id: "lab11",
    phase: "p11",
    title: "Metrics Prometheus + Grafana + Alert",
    level: "Trung cấp",
    minutes: 90,
    goal: "Expose metric RED từ API, thu thập bằng Prometheus, dashboard p95, cảnh báo khi error rate vượt ngưỡng.",
    steps: [
      {
        t: "Instrument API bằng prom-client",
        d: "Histogram cho độ trễ; label là route (template) chứ không phải URL thật để tránh bùng nổ cardinality.",
        lang: "typescript", file: "src/metrics.ts",
        code: `import client from 'prom-client';
import type { Request, Response, NextFunction } from 'express';

client.collectDefaultMetrics();

const httpDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Độ trễ HTTP',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
});

export function metricsMiddleware(req: Request, res: Response, next: NextFunction) {
  const end = httpDuration.startTimer();
  res.on('finish', () => {
    end({ method: req.method, route: req.route?.path ?? 'unknown', status: res.statusCode });
  });
  next();
}

export async function metricsHandler(_req: Request, res: Response) {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
}`
      },
      {
        t: "Prometheus scrape + alert rule",
        d: "Cảnh báo theo triệu chứng: tỉ lệ 5xx > 2% trong 5 phút.",
        lang: "yaml", file: "prometheus/prometheus.yml + rules.yml",
        code: `# prometheus.yml
global: { scrape_interval: 15s }
rule_files: [rules.yml]
scrape_configs:
  - job_name: task-api
    static_configs: [{ targets: ["api:3000"] }]

# rules.yml
groups:
  - name: task-api
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_request_duration_seconds_count{status=~"5.."}[5m]))
            / sum(rate(http_request_duration_seconds_count[5m])) > 0.02
        for: 5m
        labels: { severity: page }
        annotations:
          summary: "Tỉ lệ lỗi 5xx > 2%"
          runbook: "https://wiki.example.com/runbooks/high-error-rate"`
      },
      {
        t: "Truy vấn PromQL cho dashboard",
        d: "Ba panel cơ bản của phương pháp RED.",
        lang: "text", file: "Grafana panels",
        code: `# Rate (RPS)
sum(rate(http_request_duration_seconds_count[1m])) by (route)

# Errors (%)
100 * sum(rate(http_request_duration_seconds_count{status=~"5.."}[5m]))
    / sum(rate(http_request_duration_seconds_count[5m]))

# Duration p95
histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route))`
      }
    ],
    verify: ["Gọi /metrics thấy http_request_duration_seconds_bucket", "Tạo lỗi 500 hàng loạt → alert chuyển trạng thái Pending rồi Firing", "Dashboard hiển thị p95 theo route"],
    pitfalls: ["Dùng req.url làm label (có ID nên cardinality tăng vô hạn)", "Cảnh báo theo CPU thay vì theo trải nghiệm người dùng"]
  };
