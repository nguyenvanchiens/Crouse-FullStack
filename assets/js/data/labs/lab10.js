window.LAB_CONTENT = window.LAB_CONTENT || {};
window.LAB_CONTENT["lab10"] = {
    id: "lab10",
    phase: "p09",
    title: "Nginx reverse proxy + TLS + Blue-Green trên VPS",
    level: "Trung cấp",
    minutes: 90,
    goal: "Tự vận hành một VPS: HTTPS miễn phí, chuyển đổi blue/green không downtime bằng cách reload Nginx.",
    steps: [
      {
        t: "Cấu hình Nginx",
        d: "Upstream trỏ tới container đang active. Script deploy đổi file upstream rồi reload Nginx.",
        lang: "nginx", file: "/etc/nginx/sites-available/api.conf",
        code: `include /etc/nginx/upstreams/task-api.conf;   # upstream task_api { server 127.0.0.1:3001; }

server {
  listen 80;
  server_name api.example.com;
  return 301 https://$host$request_uri;
}

server {
  listen 443 ssl;
  http2 on;
  server_name api.example.com;

  ssl_certificate     /etc/letsencrypt/live/api.example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/api.example.com/privkey.pem;
  add_header Strict-Transport-Security "max-age=31536000" always;

  client_max_body_size 10m;

  location / {
    proxy_pass http://task_api;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 30s;
  }
}`
      },
      {
        t: "Script blue-green",
        d: "Khởi động màu mới, chờ healthy, chuyển upstream, reload Nginx, rồi mới tắt màu cũ.",
        lang: "bash", file: "deploy-bluegreen.sh",
        code: `#!/usr/bin/env bash
set -euo pipefail
IMAGE="$1"
CURRENT=$(grep -o '300[12]' /etc/nginx/upstreams/task-api.conf)
if [ "$CURRENT" = "3001" ]; then NEW=3002; COLOR=green; OLD=blue; else NEW=3001; COLOR=blue; OLD=green; fi

docker pull "$IMAGE"
docker rm -f "api-$COLOR" 2>/dev/null || true
docker run -d --name "api-$COLOR" --env-file /opt/app/.env -p "127.0.0.1:$NEW:3000" "$IMAGE"

for i in {1..30}; do
  curl -fs "http://127.0.0.1:$NEW/health" && break
  sleep 2; [ "$i" -eq 30 ] && { echo "Màu mới không healthy"; exit 1; }
done

echo "upstream task_api { server 127.0.0.1:$NEW; }" > /etc/nginx/upstreams/task-api.conf
nginx -t && systemctl reload nginx
sleep 10 && docker stop "api-$OLD" || true
echo "Đã chuyển sang $COLOR ($NEW)"`
      },
      {
        t: "Cấp chứng chỉ",
        d: "Certbot tự cài timer gia hạn.",
        lang: "bash", file: "terminal",
        code: `sudo apt install -y nginx certbot python3-certbot-nginx
sudo certbot --nginx -d api.example.com
sudo systemctl list-timers | grep certbot`
      }
    ],
    verify: ["Chạy `k6` hoặc `hey` trong lúc deploy: 0 request lỗi", "SSL Labs đạt hạng A", "Rollback = chạy lại script với image cũ"],
    pitfalls: ["Publish port container ra 0.0.0.0 nên có thể vượt qua Nginx (chỉ nên bind 127.0.0.1)", "Quên `nginx -t` trước khi reload"]
  };
