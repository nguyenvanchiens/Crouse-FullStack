/* Dự án theo bậc (dựa trên các checkpoint của roadmap.sh full-stack) + Capstone + Sự nghiệp */
window.LADDER = [
  { lv: 1, t: "Static webpage", d: "Trang giới thiệu bản thân / CV online bằng HTML + CSS, responsive, deploy GitHub Pages.", skills: ["HTML", "CSS", "Git"] },
  { lv: 2, t: "Interactivity", d: "Thêm tương tác bằng JavaScript: bộ lọc dự án, form liên hệ có validate, dark mode.", skills: ["DOM", "Events"] },
  { lv: 3, t: "External packages", d: "Dùng npm package (chart, date), bundler Vite, hiểu package.json và lockfile.", skills: ["npm", "Vite"] },
  { lv: 4, t: "CLI app", d: "task-cli / GitHub activity CLI bằng Node + TypeScript, có test.", skills: ["Node.js", "TypeScript", "Vitest"] },
  { lv: 5, t: "Simple CRUD API", d: "REST API ghi chú / blog với Postgres, validation, OpenAPI.", skills: ["NestJS", "PostgreSQL", "REST"] },
  { lv: 6, t: "Frontend app", d: "Ứng dụng React gọi API ở trên: routing, form, TanStack Query.", skills: ["React", "Tailwind"] },
  { lv: 7, t: "Complete app", d: "Ứng dụng đầy đủ có JWT auth, phân quyền, upload file, job nền, cache Redis.", skills: ["Auth", "Redis", "BullMQ"] },
  { lv: 8, t: "Deployment", d: "Đưa ứng dụng lên VPS/AWS: Docker, Nginx, TLS, domain riêng.", skills: ["Docker", "Nginx", "Linux"] },
  { lv: 9, t: "CI/CD", d: "Pipeline GitHub Actions: test → build → scan → deploy staging/prod, rollback.", skills: ["GitHub Actions", "GHCR", "OIDC"] },
  { lv: 10, t: "Infrastructure as Code", d: "Terraform dựng toàn bộ hạ tầng; Ansible cấu hình server.", skills: ["Terraform", "AWS", "Ansible"] },
  { lv: 11, t: "Monitoring", d: "Prometheus, Grafana, alert, log tập trung, trace.", skills: ["OpenTelemetry", "Prometheus", "Grafana"] },
  { lv: 12, t: "Automation & Scale", d: "Kubernetes + GitOps, autoscaling, backup tự động, runbook.", skills: ["Kubernetes", "Argo CD", "Helm"] }
];

window.CAPSTONE = {
  name: "ShopFlow: nền tảng bán hàng chạy thật",
  pitch: "Bạn nhận một yêu cầu kinh doanh, không nhận hướng dẫn. Một cửa hàng muốn bán online, có đợt flash sale 500 người cùng đặt một món, và không được trừ tiền hai lần. Bạn tự thiết kế, tự xây, tự đưa lên và tự trực. Phần chấm nằm ở cách chứng minh ghi dưới mỗi mốc.",
  architecture: [
    ["web", "Next.js: trang bán hàng và trang admin"],
    ["api", "NestJS, modular monolith: catalog, cart, order, payment, user"],
    ["worker", "BullMQ: email, xuất báo cáo, xử lý ảnh, outbox relay"],
    ["data", "PostgreSQL (dữ liệu chính), Redis (cache, giỏ hàng, rate limit), S3 (ảnh)"],
    ["events", "RabbitMQ hoặc Kafka cho order.paid, để kho và thông báo xử lý riêng"],
    ["infra", "Terraform dựng mạng, database và nơi chạy container. ECS hoặc Kubernetes đều được, chọn một và ghi lý do vào ADR"],
    ["obs", "OpenTelemetry gửi về Prometheus, Loki, Tempo; Grafana và alert theo SLO"]
  ],
  milestones: [
    { t: "Mốc 1. Nền móng (2 tuần)", items: ["Monorepo (pnpm + Turborepo), lint, commitlint, husky", "Docker Compose dev, CI chạy test với Postgres service", "ADR-001: vì sao chọn modular monolith, khi nào sẽ tách"], proof: "Xoá thư mục dự án, clone lại, chạy một lệnh. Bấm giờ tới lúc mở được trang: dưới 10 phút." },
    { t: "Mốc 2. Nghiệp vụ lõi (3 tuần)", items: ["Catalog có tìm kiếm full-text, biến thể sản phẩm, tồn kho", "Giỏ hàng (Redis), đặt hàng không bán vượt kho (transaction + lock)", "Thanh toán giả lập có webhook, Idempotency-Key, Outbox"], proof: "Kho còn 10 món, bắn 500 request đặt hàng cùng lúc: đúng 10 đơn thành công, tồn kho bằng 0. Gửi cùng một webhook 5 lần: đơn chỉ được ghi nhận thanh toán một lần." },
    { t: "Mốc 3. Bảo mật và chất lượng (1 tuần)", items: ["Đăng nhập OIDC, phân quyền admin và khách", "Testcontainers, e2e Playwright cho luồng mua hàng, k6 load test", "ZAP baseline, CodeQL và Trivy trong pipeline"], proof: "Đăng nhập bằng khách A, đổi id trên URL để xem đơn của khách B: bị chặn, và có test tự động cho trường hợp này." },
    { t: "Mốc 4. Hạ tầng và CD (2 tuần)", items: ["Terraform hai môi trường, remote state", "Đưa từ staging lên production bằng PR (Argo CD, hoặc workflow có bước duyệt nếu dùng ECS)", "Canary 10% rồi 100%, tự dừng khi tỉ lệ lỗi tăng"], proof: "Deploy một bản cố ý trả lỗi 500: canary tự dừng, người dùng thấy dưới 10% lỗi. Rollback tay dưới 2 phút, có ghi giờ." },
    { t: "Mốc 5. Vận hành (1 tuần)", items: ["SLO: 99,9% lượt checkout thành công, p95 dưới 400 ms", "Dashboard theo request, lỗi, độ trễ; alert burn-rate; runbook", "Game day: tắt Redis rồi tắt database, viết postmortem"], proof: "Nhờ người khác tắt ngẫu nhiên một thành phần. Bạn chỉ nhìn alert và dashboard mà nói được hỏng ở đâu trong 30 phút." }
  ],
  levels: [
    { t: "Chạy được", levels: ["Cần bạn ngồi cạnh chỉ thêm bước", "Người khác clone và chạy cả hệ thống bằng một lệnh, dưới 10 phút", "Có sẵn dữ liệu mẫu và chạy được trên cả ba hệ điều hành"] },
    { t: "Đúng nghiệp vụ", levels: ["Chỉ thử tay, chưa có test đồng thời", "500 request đồng thời không bán vượt kho; thử lại thanh toán không trừ tiền hai lần", "Vẫn đúng khi tắt worker hoặc broker giữa chừng rồi bật lại, không mất sự kiện"] },
    { t: "Pipeline", levels: ["Có bước deploy phải làm bằng tay, hoặc build lại image cho mỗi môi trường", "Từ merge tới production dưới 15 phút, có bước duyệt, rollback dưới 2 phút", "Canary tự dừng theo số đo, không cần người canh"] },
    { t: "Bảo mật", levels: ["Còn secret trong lịch sử git, hoặc xem được đơn của người khác", "Không secret trong git; không CVE CRITICAL chưa xử lý; phân quyền có test tự động", "Có mô hình đe doạ ngắn và ghi rõ rủi ro nào chấp nhận, vì sao"] },
    { t: "Quan sát được", levels: ["Phải SSH vào máy đọc log mới biết có lỗi", "Từ một alert tới trace và log liên quan dưới 5 phút", "Alert gắn với SLO, mỗi alert có runbook, không alert nào kêu mà không cần làm gì"] },
    { t: "Tài liệu", levels: ["README chỉ có tên dự án", "README, sơ đồ C4, ADR, runbook và video demo 5 phút", "Người chưa biết dự án đọc xong sửa được một lỗi nhỏ mà không hỏi"] },
    { t: "Trình bày", levels: ["Kể được dùng công nghệ gì nhưng không nói được vì sao", "Trình bày 45 phút: yêu cầu, ước lượng tải, thiết kế, hai đánh đổi có con số", "Trả lời được khi tải tăng 10 lần thì phần nào hỏng trước và sửa thế nào"] }
  ]
};

window.CAREER = {
  skills: [
    "Tự xây và deploy một ứng dụng fullstack có auth, DB, cache, job nền",
    "Thiết kế REST API chuẩn và schema DB chuẩn hoá, có index hợp lý",
    "Viết test nhiều tầng; pipeline CI chặn được code lỗi",
    "Đóng gói Docker tối ưu; pipeline CD có staging, duyệt tay, rollback",
    "Dựng hạ tầng bằng Terraform; vận hành cơ bản trên Kubernetes",
    "Gắn log, metric, trace; xử lý sự cố có quy trình",
    "Trình bày một thiết kế hệ thống cùng các đánh đổi trong 45 phút",
    "Dùng AI để làm nhanh hơn nhưng vẫn review và chịu trách nhiệm với code"
  ],
  portfolio: [
    ["GitHub", "Ghim 3 đến 4 repo tốt nhất. README có ảnh chụp, sơ đồ kiến trúc, link demo và cách chạy bằng một lệnh"],
    ["Capstone", "Demo chạy thật trên domain riêng, kèm video 5 phút về kiến trúc và pipeline"],
    ["Bài viết kỹ thuật", "5 đến 10 bài về việc bạn đã xử lý, có số đo trước và sau. Ví dụ: chống bán vượt kho bằng SELECT FOR UPDATE"],
    ["CV", "Một trang. Mỗi dự án ghi vấn đề, cách giải quyết và kết quả bạn tự đo được. Con số nào không đo thì đừng ghi"]
  ],
  // Mỗi câu: [câu hỏi, các ý phải có, bài học để xem lại]
  interview: [
    { t: "Kiến thức nền", q: [
      ["Chuyện gì xảy ra khi gõ URL vào trình duyệt?", ["Tra DNS ra IP, có cache ở nhiều tầng", "Mở kết nối TCP rồi bắt tay TLS (hoặc QUIC với HTTP/3)", "Gửi HTTP request, có thể qua CDN và load balancer trước khi tới ứng dụng", "Trình duyệt dựng DOM, CSSOM rồi vẽ; tải tiếp CSS, JS, ảnh"], "p00.m1.t5"],
      ["Process khác thread thế nào?", ["Process có vùng nhớ riêng; các thread trong cùng process dùng chung bộ nhớ", "Process chết không kéo process khác theo; một thread lỗi có thể làm hỏng cả process", "Thread chia sẻ dữ liệu nhanh nhưng có race condition, phải khoá"], "p00.m0.t1"],
      ["TCP khác UDP thế nào? HTTP/2 cải tiến gì so với HTTP/1.1?", ["TCP có kết nối, đúng thứ tự, gửi lại khi mất; UDP không đảm bảo nhưng ít độ trễ", "HTTP/2 ghép nhiều request trên một kết nối và nén header", "HTTP/2 vẫn bị nghẽn khi TCP mất gói; HTTP/3 chạy trên QUIC (UDP) để tránh việc đó"], "p00.m1.t3"]
    ] },
    { t: "JavaScript / Node.js", q: [
      ["Giải thích event loop và thứ tự chạy của microtask", ["Code đồng bộ chạy hết trước", "Hàng đợi microtask (Promise, `queueMicrotask`) được dọn sạch sau mỗi callback", "Rồi mới tới timer, I/O, `setImmediate`", "Hệ quả: một vòng lặp nặng chặn mọi request khác"], "p01.m0.t3"],
      ["Làm sao xử lý tác vụ CPU nặng trong Node?", ["Nói được vì sao `async` không giúp gì: việc vẫn chạy trên main thread", "Đưa sang worker thread, hoặc đẩy vào hàng đợi cho process khác", "Đo bằng độ trễ event loop trước và sau"], "p03.m0.t3"],
      ["Closure là gì? Cho ví dụ gây memory leak", ["Hàm nhớ được biến ở nơi nó được tạo ra", "Ví dụ leak: listener hoặc timer không gỡ, giữ lại object lớn", "Cách tìm: so hai heap snapshot"], "p01.m0.t1"]
    ] },
    { t: "Database", q: [
      ["Khi nào index không được dùng?", ["Bảng nhỏ hoặc truy vấn lấy phần lớn số dòng, quét cả bảng rẻ hơn", "Có hàm hoặc ép kiểu trên cột, `LIKE '%abc'`", "Index nhiều cột nhưng điều kiện không có cột đầu", "Kiểm bằng `EXPLAIN ANALYZE`, không đoán"], "p04.m1.t2"],
      ["Các isolation level và hiện tượng tương ứng", ["Read Committed (mặc định của PostgreSQL): còn non-repeatable read", "Repeatable Read: trong PostgreSQL chặn cả phantom, nhưng còn write skew", "Serializable: như chạy lần lượt, đổi lại phải thử lại khi gặp lỗi 40001"], "p04.m2.t1"],
      ["Giải quyết N+1 query thế nào?", ["Dấu hiệu: số câu truy vấn tăng theo số dòng trong danh sách", "Gộp bằng JOIN hoặc `WHERE id IN (...)`, include của ORM, DataLoader với GraphQL", "Có test hoặc log đếm số truy vấn để lỗi không quay lại"], "p04.m1.t4"],
      ["Thiết kế schema cho hệ thống đặt phòng khách sạn", ["Tách loại phòng, phòng, đơn đặt; giá chốt lưu trong đơn", "Khoảng ngày nửa mở: nhận phòng tính, trả phòng không tính", "Chặn đặt trùng ở database bằng exclusion constraint trên khoảng ngày, không chỉ kiểm tra trong code", "Nêu được truy vấn tìm phòng trống và index cho nó"], "p04.m1.t0"]
    ] },
    { t: "API & Bảo mật", q: [
      ["401 khác 403 thế nào?", ["401: chưa biết bạn là ai, đăng nhập lại có thể được", "403: biết rồi nhưng không có quyền, đăng nhập lại không giúp gì", "Tài nguyên của người khác có thể trả 404 để không lộ là nó tồn tại"], "p03.m2.t1"],
      ["Làm sao để thanh toán idempotent?", ["Client gửi `Idempotency-Key`, server lưu key kèm kết quả với ràng buộc UNIQUE", "Hai request cùng key tới cùng lúc: một cái chạy, cái kia chờ hoặc nhận 409", "Cùng key nhưng khác nội dung thì từ chối", "Webhook từ cổng thanh toán cũng phải chống trùng theo id sự kiện"], "p03.m2.t4"],
      ["JWT và session: ưu nhược điểm", ["Session thu hồi được ngay, đổi lại phải tra kho lưu mỗi request", "JWT kiểm tra được không cần kho lưu, nhưng khó thu hồi trước hạn", "Cách hay dùng: access token ngắn hạn, refresh token xoay vòng và thu hồi được", "Với web, lưu trong cookie HttpOnly thay vì localStorage"], "p05.m0.t1"],
      ["Giải thích XSS, CSRF, SQL injection và cách phòng chống", ["XSS: script lạ chạy trong trang. Encode khi hiển thị, thêm CSP", "CSRF: trang khác lợi dụng cookie để gửi request. SameSite, token hoặc kiểm tra Origin", "SQL injection: dữ liệu bị hiểu thành câu lệnh. Dùng tham số, danh sách cho phép với tên cột"], "p05.m2.t0"]
    ] },
    { t: "DevOps / CI/CD", q: [
      ["Mô tả pipeline CI/CD bạn đã xây", ["Kể theo dự án thật: từng bước, mất bao lâu, chặn được lỗi gì", "Một image đi qua mọi môi trường", "Có bước duyệt, smoke test sau deploy và cách rollback", "Một điều bạn đã đo và cải thiện"], "p08.m0.t1"],
      ["Blue-green khác canary thế nào?", ["Blue-green: hai môi trường đủ cỡ, chuyển toàn bộ traffic một lần, quay lại nhanh, tốn tài nguyên", "Canary: đưa một phần nhỏ traffic, nhìn số đo rồi tăng dần", "Cả hai đều cần schema database tương thích với hai phiên bản"], "p08.m3.t2"],
      ["Làm sao migrate DB không downtime?", ["Mở rộng, chép dữ liệu, chuyển sang đọc cái mới, thu gọn sau cùng", "Mỗi bước chạy được với cả code cũ và code mới", "`CREATE INDEX CONCURRENTLY`, đặt `lock_timeout`, chép dữ liệu theo lô"], "p04.m3.t2"],
      ["Readiness khác liveness thế nào?", ["Readiness sai: ngừng nhận traffic, container vẫn chạy", "Liveness sai: container bị khởi động lại", "Đừng kiểm tra database trong liveness: database chậm sẽ kéo cả cụm khởi động lại"], "p10.m1.t2"],
      ["Vì sao không nên dùng tag latest?", ["Không biết chính xác bản nào đang chạy, hai máy có thể chạy hai bản khác nhau", "Rollback không có gì để quay về", "Dùng git sha hoặc digest"], "p07.m1.t4"]
    ] },
    { t: "System Design", q: [
      ["Thiết kế URL shortener", ["Hỏi yêu cầu và ước lượng tải đọc, ghi, dung lượng trước", "Cách sinh mã và xử lý trùng", "Cache cho đọc; chọn 301 hay 302 tuỳ có cần đếm lượt bấm", "Đếm lượt bấm bất đồng bộ để không làm chậm chuyển hướng"], "p12.m4.t0"],
      ["Thiết kế rate limiter", ["So sánh token bucket với sliding window", "Đếm trong Redis bằng thao tác nguyên tử (Lua) vì có nhiều máy chủ", "Trả 429 kèm `Retry-After`", "Redis chết thì cho qua hay chặn, và vì sao"], "p12.m4.t1"],
      ["Thiết kế hệ thống thông báo", ["Hàng đợi riêng cho từng kênh: email, SMS, push", "Chống gửi trùng, thử lại có giới hạn, dead letter queue", "Tuỳ chọn của người dùng và giới hạn tần suất"], "p12.m4.t4"],
      ["Làm sao đảm bảo không mất sự kiện khi vừa ghi DB vừa publish message?", ["Ghi hai nơi không cùng transaction nên có thể thành công một nửa", "Outbox: ghi sự kiện vào bảng trong cùng transaction, worker đọc rồi publish", "Kết quả là gửi ít nhất một lần, nên bên nhận phải idempotent"], "p12.m2.t4"]
    ] }
  ],
  habits: [
    "Mỗi chương ra một sản phẩm có trên GitHub, kể cả khi còn xấu",
    "Phần lớn thời gian là tự gõ code và làm bài tập, không phải đọc hay xem video",
    "Giải thích lại bằng lời của mình. Chỗ nào nói không trôi là chỗ chưa hiểu",
    "Mỗi tuần đọc code của một dự án mã nguồn mở tốt, ví dụ NestJS, Cal.com, Supabase",
    "Nhờ người khác review code và phỏng vấn thử, rồi làm lại cho họ",
    "Học đều mỗi ngày một ít tốt hơn dồn vào cuối tuần"
  ]
};
