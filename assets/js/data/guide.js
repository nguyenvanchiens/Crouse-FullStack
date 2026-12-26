/* Trang "Cách học": các chặng, vòng học một bài, thế nào là xong, nhịp học.
 * Thời lượng mỗi chương (weeks) trong phases.js tính theo 15–20 giờ/tuần, nên 1 tuần ≈ 17,5 giờ học.
 */
window.GUIDE = {
  hoursPerWeek: 17.5,

  paces: [
    { h: 8, t: 'Vừa đi làm, học buổi tối', d: 'Khoảng 1 giờ tối thứ 2–6 và 3 giờ cuối tuần.' },
    { h: 12, t: 'Vừa đi làm, học đều', d: 'Khoảng 1,5 giờ mỗi tối và 4–5 giờ cuối tuần.' },
    { h: 17.5, t: 'Nhịp chuẩn của khóa học', d: '15–20 giờ mỗi tuần, đúng với số tuần ghi ở từng chương.' },
    { h: 35, t: 'Học toàn thời gian', d: 'Khoảng 7 giờ mỗi ngày, 5 ngày một tuần.' }
  ],

  stages: [
    {
      t: 'Nền móng',
      ids: ['p00', 'p01', 'p02'],
      why: 'Mọi thứ về sau đều đứng trên phần này: terminal, Git, mạng, HTTP và một ngôn ngữ lập trình dùng thành thạo.',
      can: [
        'Làm việc hằng ngày trên terminal Linux, SSH vào máy chủ, đọc log',
        'Dùng Git theo quy trình nhóm: nhánh, merge request, xử lý conflict',
        'Giải thích một request đi từ trình duyệt tới máy chủ như thế nào',
        'Viết chương trình TypeScript có kiểu chặt, chia module, xử lý bất đồng bộ đúng',
        'Hiểu trình duyệt gọi API thế nào: DOM, fetch, cookie, CORS'
      ],
      gate: [
        'Qua bài kiểm tra chương 00 và 01',
        'Chương trình task-cli qua bộ kiểm tra trên máy bạn',
        'Bộ git-gym qua hết năm tình huống'
      ]
    },
    {
      t: 'Backend cốt lõi',
      ids: ['p03', 'p04', 'p05', 'p06'],
      why: 'Đây là trái tim của nghề backend: API, database, bảo mật và kiểm thử. Học chậm và kỹ nhất ở chặng này.',
      can: [
        'Thiết kế và viết REST API bằng NestJS có validation, xử lý lỗi, phân trang, tài liệu OpenAPI',
        'Thiết kế schema PostgreSQL chuẩn hoá, đặt index đúng, đọc EXPLAIN, dùng transaction',
        'Làm đăng nhập, phân quyền, chống các lỗi OWASP phổ biến',
        'Viết unit test, integration test với database thật và chặn code lỗi bằng CI'
      ],
      gate: [
        'Task API dựng từ thư mục trống qua hết bộ nghiệm thu api-check',
        'Qua db-clinic (truy vấn chậm, bán vượt kho) và vuln-shop (tìm và vá lỗ hổng)',
        'Đến đây đã có đủ sản phẩm để ứng tuyển thực tập hoặc Junior Backend'
      ]
    },
    {
      t: 'Đưa lên production',
      ids: ['p07', 'p08', 'p09'],
      why: 'Code chỉ có giá trị khi chạy được cho người dùng. Chặng này biến bạn thành người tự đóng gói, tự dựng pipeline và tự đưa hệ thống lên cloud.',
      can: [
        'Viết Dockerfile tối ưu, chạy cả hệ thống bằng Docker Compose',
        'Dựng pipeline CI/CD từ merge request tới production bằng GitHub Actions hoặc Jenkins, có duyệt và rollback',
        'Tích hợp quét bảo mật vào pipeline',
        'Dựng hạ tầng AWS bằng Terraform, cấu hình Nginx và TLS'
      ],
      gate: [
        'Đối chiếu đủ mục kiểm chứng của các lab Dockerfile, Compose, GitHub Actions và Terraform',
        'deploy-watch đo được: đổi phiên bản không rớt request, rollback dưới 2 phút',
        'Hạ tầng dựng lại được từ đầu chỉ bằng code'
      ]
    },
    {
      t: 'Vận hành & mở rộng',
      ids: ['p10', 'p11', 'p12'],
      why: 'Từ Junior lên Mid: chạy hệ thống trên Kubernetes, biết nó đang khoẻ hay ốm, và thiết kế được hệ thống chịu tải lớn.',
      can: [
        'Deploy và vận hành ứng dụng trên Kubernetes theo GitOps',
        'Đặt metrics, log, trace, cảnh báo theo SLO và xử lý sự cố có quy trình',
        'Thiết kế hệ thống: cache, queue, sharding, các mẫu chống lỗi dây chuyền',
        'Trả lời được một buổi phỏng vấn system design 45 phút'
      ],
      gate: [
        'Tìm đúng nguyên nhân gốc trong bộ sự cố incident, mỗi sự cố dưới 30 phút',
        'Qua các bài thực chiến của chương 10, 11 và 12',
        'Ghi âm được ba bài trình bày thiết kế 45 phút và tự chấm đạt theo thang điểm'
      ]
    },
    {
      t: 'Hoàn thiện & đi làm',
      ids: ['p13'],
      why: 'Dùng AI đúng cách trong công việc, rồi gom mọi thứ vào một sản phẩm hoàn chỉnh để chứng minh năng lực.',
      can: [
        'Dùng AI để tăng tốc mà vẫn tự kiểm soát chất lượng code',
        'Tích hợp LLM vào backend: gọi API, streaming, RAG, tool calling',
        'Hoàn thành Capstone ShopFlow và portfolio để ứng tuyển'
      ],
      gate: [
        'Capstone đạt mức Đạt ở mọi hạng mục của thang chấm',
        'Cả năm việc ở trang Đích đến đều có bằng chứng'
      ]
    }
  ],

  loop: [
    ['Đọc mục tiêu', 'Dòng "Học xong bạn làm được" cho biết cuối bài phải làm được gì. Đọc bài để tìm đúng thứ đó.'],
    ['Đọc và chạy thử', 'Gõ lại đoạn code quan trọng, sửa một chỗ rồi đoán kết quả trước khi chạy. Video chỉ là phần tham khảo.'],
    ['Tự làm bài tập', 'Làm trước khi mở gợi ý. Chưa đạt thì đọc phần giải thích của tiêu chí đầu tiên, sửa rồi chấm lại. Sai vài lần là bình thường.'],
    ['Bí thật thì xem lời giải', 'Sau ba lần chưa đạt, lời giải mẫu sẽ mở. Đọc hiểu, đóng lại, tự viết. Bài đó quay lại sau 3 ngày để bạn làm lần nữa.'],
    ['Trả lời câu hỏi', 'Câu nào sai thì đọc giải thích rồi trả lời lại. Các câu hỏi vào lịch ôn, quay lại sau 1 đến 90 ngày.'],
    ['Hết phần thì làm mini project', 'Mini project không có hướng dẫn từng bước, chỉ có tiêu chí đạt và cách tự kiểm.']
  ],

  done: [
    ['Bài học', 'Qua mọi bài tập và trả lời đúng mọi câu hỏi của bài', 'Trang web chạy bài của bạn'],
    ['Bài kiểm tra chương', 'Đúng ít nhất 16/20 câu, đề đổi sau mỗi lần làm', 'Trang web'],
    ['Bộ kiểm tra trên máy bạn', 'Qua hết tiêu chí, script in ra mã hoàn thành', 'Script chạy vào sản phẩm của bạn'],
    ['Mini project, lab, dự án', 'Mỗi mục đúng khi làm theo cách kiểm ghi bên cạnh', 'Bạn tự chấm, nên hãy trung thực'],
    ['Chương', 'Đạt mọi bài bắt buộc, qua bài kiểm tra, đủ tiêu chí dự án', 'Tổng hợp của các phần trên']
  ],

  // Tuần học mẫu ở nhịp 10–12 giờ/tuần
  week: [
    ['Thứ 2 – 6', '1–1,5 giờ mỗi tối', 'Ôn các câu đến hạn trong 10 phút, rồi học một bài cho tới khi đạt.'],
    ['Thứ 7', '3 giờ', 'Làm mini project, lab hoặc một mốc của dự án chương. Push code lên GitHub.'],
    ['Chủ nhật', '1–2 giờ', 'Làm một bài ở trang Thực chiến, xem mục Phần còn yếu, xuất file sao lưu.']
  ],

  rules: [
    'Học theo thứ tự chặng. Chương sau dùng kiến thức chương trước; nhảy cóc sẽ phải quay lại.',
    'Không sang chương mới khi chưa làm dự án cuối của chương cũ. Dự án là nơi kiến thức thành kỹ năng.',
    'Thực hành nhiều hơn đọc: khoảng 60% thời gian là gõ code, làm lab, làm dự án.',
    'Mỗi tuần push code lên GitHub ít nhất một lần. Sau một năm đó là portfolio của bạn.',
    'Bí quá 30 phút thì hỏi người khác hoặc hỏi AI về cách nghĩ, đừng xin đáp án. Sau đó tự viết lại mà không nhìn.',
    'Ôn câu đến hạn trước khi học bài mới. Nhớ lại cách quãng giữ được lâu hơn đọc lại nhiều lần.',
    'Chậm mà đều hơn nhanh rồi bỏ. Học 1 giờ mỗi ngày tốt hơn học 10 giờ một ngày rồi nghỉ hai tuần.'
  ],

  // Lối tắt cho người đang đi làm cần một kỹ năng ngay
  shortcuts: [
    {
      t: 'Công ty đang dùng GitLab + Jenkins, cần hiểu ngay',
      steps: [
        ['p00', 'Chương 00, phần Linux và phần Git'],
        ['p07', 'Chương 07: Docker & Container'],
        ['p08', 'Chương 08, phần khái niệm và phần Jenkins thực chiến'],
        ['lab13', 'Lab: GitLab → Jenkins với nhánh builds/dev và builds/prod']
      ],
      note: 'Khoảng 3–4 tuần ở nhịp 10 giờ/tuần. Xong thì quay lại học theo thứ tự chặng.'
    },
    {
      t: 'Được giao viết API ngay',
      steps: [
        ['p00', 'Chương 00, phần Internet, HTTP và Web'],
        ['p03', 'Chương 03: Backend Core với Node.js & NestJS'],
        ['p04', 'Chương 04, ba phần đầu'],
        ['p05', 'Chương 05, hai phần đầu']
      ],
      note: 'Học song song với việc làm; mỗi bài học xong áp dụng luôn vào task thật.'
    }
  ]
};
