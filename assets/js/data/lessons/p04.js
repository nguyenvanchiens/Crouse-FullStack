/* Nội dung bài học chương p04 */
window.LESSON_CONTENT = window.LESSON_CONTENT || {};
Object.assign(window.LESSON_CONTENT, {
  "p04.m0.t0": {
    videos: [
      { id: "fNf75u_7GXw", title: "Học SQL 25. Hiểu rõ các câu lệnh INNER JOIN, LEFT JOIN, RIGHT JOIN trong SQL", channel: "TITV", lang: "vi", minutes: 22, embed: true }
    ],
    sections: [
      {
        h: "SELECT hoạt động theo thứ tự logic nào?",
        p: [
          "Bạn viết `SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT`, nhưng Postgres xử lý theo thứ tự logic khác: `FROM`/`JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`.",
          "Hiểu thứ tự này giải thích nhiều lỗi quen thuộc. Ví dụ bạn không dùng được alias định nghĩa trong `SELECT` ở mệnh đề `WHERE`, vì lúc `WHERE` chạy thì alias chưa tồn tại. Nhưng `ORDER BY` lại dùng được alias, vì nó chạy sau `SELECT`.",
          "`WHERE` lọc từng dòng trước khi gom nhóm. `HAVING` lọc các nhóm sau khi đã tính hàm tổng hợp như `COUNT`, `SUM`. Điều kiện nào lọc được sớm bằng `WHERE` thì nên đặt ở `WHERE` để giảm dữ liệu phải gom."
        ]
      },
      {
        h: "Các loại JOIN",
        p: [
          "JOIN ghép dòng của hai bảng theo điều kiện. Chọn sai loại JOIN là nguồn gốc của báo cáo thiếu hoặc thừa dữ liệu.",
          "Khoảng thời gian luôn viết đủ hai đầu theo kiểu nửa mở: `>= đầu kỳ AND < đầu kỳ sau`. Thiếu cận trên thì sang kỳ sau báo cáo tự cộng thêm đơn mới. Viết `<= '2026-03-31'` thì mất gần trọn ngày 31, vì mốc đó được hiểu là 0 giờ."
        ],
        list: [
          "`INNER JOIN`: chỉ giữ cặp dòng khớp ở cả hai bên. Khách hàng chưa có đơn sẽ biến mất khỏi kết quả.",
          "`LEFT JOIN`: giữ mọi dòng bên trái, bên phải không khớp thì điền NULL. Dùng khi cần liệt kê cả khách hàng chưa mua gì.",
          "`RIGHT JOIN`: ngược lại với LEFT; thực tế thường đổi chỗ bảng và dùng LEFT cho dễ đọc.",
          "`FULL OUTER JOIN`: giữ tất cả dòng hai bên, hay dùng khi đối soát dữ liệu giữa hai nguồn.",
          "`CROSS JOIN`: tích Descartes, mỗi dòng bên trái ghép với mọi dòng bên phải. Hữu ích để sinh lưới ngày × sản phẩm.",
          "Self join: bảng join với chính nó, ví dụ nhân viên và quản lý nằm cùng bảng `employees`."
        ],
        code: {
          lang: "sql",
          file: "report.sql",
          src: `-- Doanh thu quý 1/2026 theo khách hàng, chỉ lấy khách chi hơn 5 triệu
SELECT c.id,
       c.full_name,
       COUNT(o.id)   AS order_count,
       SUM(o.total)  AS revenue
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'paid'
  AND o.created_at >= '2026-01-01 00:00+07'   -- có cận dưới
  AND o.created_at <  '2026-04-01 00:00+07'   -- và cận trên, không lấy đúng mốc này
GROUP BY c.id, c.full_name
HAVING SUM(o.total) > 5000000
ORDER BY revenue DESC
LIMIT 20;
--  id |   full_name   | order_count |   revenue
--   1 | Nguyễn Văn An |           2 | 11180000.00

-- Khách hàng chưa từng đặt đơn: LEFT JOIN + lọc NULL
SELECT c.id, c.email
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;`
        }
      },
      {
        h: "Subquery, EXISTS và UNION",
        p: [
          "Subquery là truy vấn lồng trong truy vấn khác. Với câu hỏi dạng \"có tồn tại hay không\", `EXISTS` thường rõ ý và an toàn hơn `IN`. Đặc biệt `NOT IN` với subquery có giá trị NULL sẽ trả về rỗng một cách bất ngờ, còn `NOT EXISTS` thì không bị vấn đề này.",
          "`UNION` gộp kết quả của hai truy vấn có cùng số cột và kiểu tương thích, đồng thời loại bỏ dòng trùng. `UNION ALL` giữ nguyên mọi dòng và nhanh hơn vì không phải khử trùng. Nếu bạn biết chắc không có trùng hoặc không quan tâm, hãy dùng `UNION ALL`."
        ],
        code: {
          lang: "sql",
          file: "subquery.sql",
          src: `-- Sản phẩm đã từng được bán ít nhất một lần
SELECT p.id, p.name
FROM products p
WHERE EXISTS (
  SELECT 1 FROM order_items oi WHERE oi.product_id = p.id
);

-- Gộp hai nguồn thành một dòng hoạt động của cửa hàng
SELECT 'khách mới' AS kind, id, created_at FROM customers
UNION ALL
SELECT 'đơn mới'   AS kind, id, created_at FROM orders
ORDER BY created_at DESC
LIMIT 50;`
        }
      },
      {
        h: "Bộ đồ nghề cho báo cáo: CASE, COALESCE, FILTER, date_trunc, generate_series",
        p: [
          "Phần lớn báo cáo thật cần vài công cụ nữa ngoài `SUM` và `GROUP BY`. Học theo ví dụ dưới: bảng theo ngày của tuần 13 đến 19/4/2026, ngày không có đơn vẫn phải hiện."
        ],
        list: [
          "`CASE WHEN điều_kiện THEN a ELSE b END`: rẽ nhánh trong một cột.",
          "`COALESCE(x, 0)`: lấy giá trị đầu tiên khác NULL. `SUM` trên không dòng nào trả NULL chứ không phải 0.",
          "`COUNT(*) FILTER (WHERE ...)`: đếm có điều kiện, vài con số khác nhau trong một lượt quét.",
          "`date_trunc('month', t, 'Asia/Ho_Chi_Minh')`: cắt về đầu tháng theo giờ Việt Nam. Thiếu múi giờ thì cắt theo TimeZone của kết nối, đơn lúc 23:30 đêm giao thừa có thể rơi sang năm khác.",
          "`generate_series(a, b, bước)`: sinh dãy số hoặc dãy ngày, dùng làm khung để `LEFT JOIN`.",
          "`DISTINCT ON (customer_id) ... ORDER BY customer_id, created_at DESC`: giữ dòng đầu của mỗi nhóm, chỉ có ở PostgreSQL."
        ],
        code: {
          lang: "sql",
          file: "report_tools.sql",
          src: `SELECT d::date AS day,
       COUNT(o.id)                                         AS orders,
       COUNT(o.id) FILTER (WHERE o.status = 'pending')     AS pending,
       COALESCE(SUM(o.total) FILTER (WHERE o.status = 'paid'), 0) AS revenue,
       CASE WHEN COUNT(o.id) = 0 THEN 'không có đơn' ELSE '' END  AS note
FROM generate_series(date '2026-04-13', date '2026-04-20', interval '1 day') d
LEFT JOIN orders o
  ON (o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = d::date
GROUP BY d
ORDER BY d;

-- Số đơn theo tháng, tính theo giờ Việt Nam
SELECT date_trunc('month', created_at, 'Asia/Ho_Chi_Minh') AS month, COUNT(*)
FROM orders GROUP BY month ORDER BY month;

-- Đơn mới nhất của mỗi khách
SELECT DISTINCT ON (customer_id) customer_id, id, total
FROM orders
ORDER BY customer_id, created_at DESC, id DESC;`
        }
      }
    ],
    summary: [
      "Thứ tự logic: FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.",
      "WHERE lọc dòng trước khi gom nhóm, HAVING lọc nhóm sau khi tổng hợp.",
      "LEFT JOIN + `IS NULL` là mẫu tìm bản ghi \"không có liên kết\".",
      "Ưu tiên `EXISTS`/`NOT EXISTS` thay cho `NOT IN` khi subquery có thể chứa NULL.",
      "`UNION ALL` nhanh hơn `UNION` vì không khử trùng.",
      "Khoảng thời gian viết nửa mở: `>= đầu kỳ AND < đầu kỳ sau`.",
      "`COALESCE`, `FILTER`, `date_trunc` (kèm múi giờ) và `generate_series` là bộ công cụ của báo cáo."
    ],
    pitfalls: [
      "Đặt điều kiện của bảng bên phải vào `WHERE` sau một `LEFT JOIN` (ví dụ `WHERE o.status = 'paid'`) vô tình biến nó thành INNER JOIN. Hãy đưa điều kiện đó vào mệnh đề `ON` nếu muốn giữ các dòng không khớp.",
      "Dùng `NOT IN (SELECT ...)` khi cột có NULL khiến kết quả rỗng. Dùng `NOT EXISTS` thay thế.",
      "`SELECT *` trong code ứng dụng làm tải thừa cột và dễ vỡ khi schema đổi. Hãy liệt kê cột cần dùng.",
      "Lọc “tháng 3” bằng `created_at BETWEEN '2026-03-01' AND '2026-03-31'`: mất đơn cả ngày 31. Dấu hiệu là doanh thu tháng luôn lệch với kế toán đúng một ngày."
    ],
    quiz: [
      {
        q: "Báo cáo “khách chi trên 10 triệu trong quý” cần lọc theo tổng tiền của từng khách. Điều kiện `SUM(o.total) > 10000000` đặt ở đâu?",
        options: ["HAVING, sau GROUP BY", "WHERE, trước GROUP BY", "ORDER BY, kèm LIMIT", "ON của phép JOIN"],
        answer: 0,
        explain: "HAVING chạy sau khi gom nhóm nên dùng được SUM. Đặt ở WHERE, PostgreSQL báo `aggregate functions are not allowed in WHERE` vì lúc đó chưa có nhóm nào."
      },
      {
        q: "Truy vấn nào liệt kê đúng khách hàng chưa có đơn nào?",
        options: [
          "customers INNER JOIN orders ... WHERE o.id IS NULL",
          "customers LEFT JOIN orders ... WHERE o.id IS NULL",
          "customers LEFT JOIN orders ... WHERE o.status = NULL",
          "customers FULL JOIN orders ... WHERE c.id IS NULL"
        ],
        answer: 1,
        explain: "LEFT JOIN giữ mọi khách, khách không có đơn thì `o.id` là NULL. INNER JOIN đã loại họ từ đầu. So sánh `= NULL` không bao giờ đúng, phải dùng `IS NULL`. Điều kiện `c.id IS NULL` lại tìm đơn không có khách."
      },
      {
        q: "Gộp email khách mua hàng với email khách đăng ký nhận tin để gửi một chiến dịch, mỗi người chỉ được nhận một thư. Dùng gì?",
        options: [
          "UNION ALL, vì nhanh hơn và không mất dòng nào",
          "INNER JOIN theo email để ghép hai danh sách lại",
          "UNION, vì nó bỏ các email trùng giữa hai nguồn",
          "CROSS JOIN rồi thêm DISTINCT ở ngoài cùng"
        ],
        answer: 2,
        explain: "UNION khử trùng nên mỗi email còn một dòng. UNION ALL nhanh hơn nhưng giữ dòng trùng, người có ở cả hai danh sách nhận hai thư. INNER JOIN chỉ còn người có ở cả hai nơi."
      }
    ]
  },

  "p04.m0.t1": {
    videos: [
      { id: "nc1BQUb64ek", title: "SQL Window Function (SQL OVER PARTITION BY) Tự Học SQL CSDL Nâng Cao", channel: "Vịt làm Data", lang: "vi", minutes: 18, embed: true },
      { id: "LJC8277LONg", title: "SQL WITH Clause | Clearly Explained | CTEs vs Subqueries vs Temp Tables | Recursive CTEs", channel: "Maven Analytics", lang: "en", minutes: 13, embed: true }
    ],
    sections: [
      {
        h: "CTE: đặt tên cho từng bước truy vấn",
        p: [
          "CTE (Common Table Expression) viết bằng `WITH` cho phép bạn đặt tên cho một truy vấn con rồi dùng lại như một bảng tạm. Truy vấn dài 60 dòng trở nên dễ đọc vì mỗi bước có tên rõ ràng: `paid_orders`, `monthly_revenue`, ...",
          "Từ PostgreSQL 12, CTE không đệ quy và chỉ được tham chiếu một lần sẽ được planner \"inline\" vào truy vấn chính, nên thường không chậm hơn subquery. Nếu bạn muốn ép Postgres tính CTE một lần rồi dùng lại, có thể viết `WITH x AS MATERIALIZED (...)`; ngược lại `NOT MATERIALIZED` để ép inline."
        ]
      },
      {
        h: "Recursive CTE cho dữ liệu dạng cây",
        p: [
          "Danh mục sản phẩm, cây bình luận, sơ đồ tổ chức đều là dữ liệu cây lưu bằng cột `parent_id`. `WITH RECURSIVE` gồm hai phần nối bằng `UNION ALL`: phần neo (anchor) lấy nút gốc, phần đệ quy join bảng với chính kết quả vừa sinh ra. Vòng lặp dừng khi phần đệ quy không trả thêm dòng nào.",
          "Hãy thêm cột `depth` hoặc giới hạn độ sâu để phòng dữ liệu bị vòng lặp (A là cha B, B lại là cha A). PostgreSQL 14+ còn có mệnh đề `CYCLE` để phát hiện chu trình."
        ],
        code: {
          lang: "sql",
          file: "category_tree.sql",
          src: `CREATE TABLE categories (
  id        int PRIMARY KEY,
  parent_id int REFERENCES categories(id),
  name      text NOT NULL
);
INSERT INTO categories VALUES
  (1, NULL, 'Điện tử'), (2, 1, 'Âm thanh'), (3, 2, 'Tai nghe'),
  (4, 1, 'Phụ kiện máy tính'), (5, NULL, 'Nhà cửa');

-- Toàn bộ danh mục nằm dưới "Điện tử" (id = 1), kèm đường dẫn
WITH RECURSIVE tree AS (
  SELECT id, parent_id, name, 1 AS depth, name AS path
  FROM categories
  WHERE id = 1
  UNION ALL
  SELECT c.id, c.parent_id, c.name, t.depth + 1, t.path || ' > ' || c.name
  FROM categories c
  JOIN tree t ON c.parent_id = t.id
  WHERE t.depth < 10
)
SELECT id, name, depth, path FROM tree ORDER BY path;`
        }
      },
      {
        h: "Window function: tính toán mà không gộp dòng",
        p: [
          "Khác với `GROUP BY` gộp nhiều dòng thành một, window function tính trên một \"cửa sổ\" các dòng liên quan nhưng vẫn giữ nguyên từng dòng. Cú pháp chung là `hàm() OVER (PARTITION BY ... ORDER BY ...)`.",
          "Ví dụ thực tế: lấy đơn hàng mới nhất của mỗi khách, xếp hạng sản phẩm bán chạy trong từng danh mục, tính doanh thu lũy kế theo ngày, so sánh doanh thu tháng này với tháng trước."
        ],
        list: [
          "`ROW_NUMBER()`: đánh số 1, 2, 3... không trùng, kể cả khi giá trị bằng nhau.",
          "`RANK()`: giá trị bằng nhau cùng hạng và bỏ qua hạng kế (1, 1, 3). `DENSE_RANK()` không bỏ hạng (1, 1, 2).",
          "`LAG()`/`LEAD()`: lấy giá trị của dòng trước/sau trong cửa sổ.",
          "`SUM() OVER (ORDER BY ...)`: tổng luỹ kế. Mặc định các dòng có cùng giá trị ORDER BY được cộng một lượt và nhận cùng tổng; thêm `ROWS UNBOUNDED PRECEDING` để cộng dồn từng dòng."
        ],
        code: {
          lang: "sql",
          file: "window.sql",
          src: `-- Đơn mới nhất của mỗi khách. Thêm id để không bốc thăm khi hai đơn cùng giây
SELECT id, customer_id, total, created_at
FROM (
  SELECT o.*,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC, id DESC) AS rn
  FROM orders o
) x
WHERE rn = 1;

-- Luỹ kế doanh thu theo từng đơn
SELECT id, created_at, total,
       SUM(total) OVER (ORDER BY created_at, id ROWS UNBOUNDED PRECEDING) AS running_total
FROM orders
WHERE status = 'paid'
ORDER BY created_at, id;`
        }
      },
      {
        h: "So với tháng trước: LAG so với DÒNG trước, không phải tháng trước",
        p: [
          "Đây là lỗi làm sai báo cáo mà không ai thấy. Tháng 3/2026 của shop không có đơn nào đã trả tiền, nên sau `GROUP BY` không có dòng cho tháng 3. `LAG` của tháng 4 lấy dòng liền trước, tức tháng 2, và báo cáo ghi “tháng 4 tăng 127% so với tháng trước” trong khi tháng trước bằng 0.",
          "Cách đúng gồm ba bước: sinh đủ các tháng bằng `generate_series`, `LEFT JOIN` doanh thu vào rồi `COALESCE` thành 0, sau đó mới `LAG`. Chia cho `NULLIF(tháng_trước, 0)`: tháng trước bằng 0 thì kết quả là NULL (hiện “không so được”) thay vì lỗi chia cho 0."
        ],
        code: {
          lang: "sql",
          file: "monthly_growth.sql",
          src: `WITH months AS (
  SELECT m::date AS month
  FROM generate_series(date '2026-01-01', date '2026-05-01', interval '1 month') m
), revenue AS (
  SELECT date_trunc('month', created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS month,
         SUM(total) AS revenue
  FROM orders WHERE status = 'paid' GROUP BY 1
), filled AS (
  SELECT m.month, COALESCE(r.revenue, 0) AS revenue
  FROM months m LEFT JOIN revenue r USING (month)
)
SELECT month, revenue,
       round(100 * (revenue - LAG(revenue) OVER w) / NULLIF(LAG(revenue) OVER w, 0), 1) AS growth_pct
FROM filled
WINDOW w AS (ORDER BY month)
ORDER BY month;
--    month    |  revenue   | growth_pct
--  2026-01-01 | 9970000.00 |
--  2026-02-01 | 2190000.00 |      -78.0
--  2026-03-01 |          0 |     -100.0
--  2026-04-01 | 4980000.00 |
--  2026-05-01 |  525000.00 |      -89.5`
        }
      }
    ],
    summary: [
      "CTE (`WITH`) giúp chia truy vấn phức tạp thành các bước có tên, dễ đọc và dễ debug.",
      "`WITH RECURSIVE` = phần neo + `UNION ALL` + phần đệ quy; phù hợp để duyệt dữ liệu cây.",
      "Window function tính trên tập dòng liên quan mà không gộp dòng như GROUP BY.",
      "ROW_NUMBER để lấy top-N mỗi nhóm; RANK/DENSE_RANK để xếp hạng; LAG/LEAD để so sánh dòng kề.",
      "Trước khi so kỳ này với kỳ trước, lấp đủ các kỳ trống bằng `generate_series` + `LEFT JOIN` + `COALESCE`."
    ],
    pitfalls: [
      "Không đặt giới hạn độ sâu trong recursive CTE: dữ liệu có chu trình sẽ làm truy vấn chạy mãi. Thêm điều kiện `depth < N` hoặc dùng mệnh đề `CYCLE`.",
      "Lọc theo kết quả window function ngay trong `WHERE` (ví dụ `WHERE ROW_NUMBER() OVER(...) = 1`) là lỗi, vì WHERE chạy trước window. Hãy bọc trong subquery hoặc CTE rồi mới lọc.",
      "Quên `ORDER BY` trong `OVER()` khi dùng `LAG` hoặc tổng lũy kế khiến thứ tự không xác định và kết quả sai.",
      "Dùng `LAG` trên bảng doanh thu tháng bị thiếu tháng: phần trăm tăng trưởng sai mà không có lỗi nào. Kiểm tra bằng cách đếm số dòng, 12 tháng phải ra 12 dòng."
    ],
    quiz: [
      {
        q: "Bạn cần đúng một đơn mới nhất cho mỗi khách, kể cả khi hai đơn trùng thời điểm. Hàm nào phù hợp nhất?",
        options: ["RANK()", "DENSE_RANK()", "COUNT(*)", "ROW_NUMBER()"],
        answer: 3,
        explain: "ROW_NUMBER đánh số không trùng nên lọc `rn = 1` luôn ra một dòng. RANK và DENSE_RANK cho hai đơn bằng nhau cùng hạng 1, kết quả có hai dòng cho một khách. Nhớ thêm `id` vào ORDER BY để dòng được chọn là cố định."
      },
      {
        q: "Recursive CTE duyệt cây danh mục chạy mãi không xong. Nguyên nhân hay gặp nhất?",
        options: [
          "Dữ liệu có vòng: A là cha của B và B lại là cha của A",
          "Phần neo dùng WHERE nên chỉ trả về một dòng gốc",
          "Cây sâu hơn 100 tầng, vượt giới hạn mặc định",
          "Dùng UNION ALL trong khi đúng ra phải JOIN"
        ],
        answer: 0,
        explain: "Phần đệ quy chỉ dừng khi không sinh thêm dòng. Có vòng thì luôn sinh thêm. PostgreSQL không có giới hạn 100 vòng nào, nên phải tự chặn bằng cột depth hoặc mệnh đề CYCLE. UNION ALL là cú pháp bình thường của CTE đệ quy."
      },
      {
        q: "Bảng đơn hàng cần hiện mỗi đơn kèm tổng chi của khách đặt đơn đó. Vì sao `SUM(total) OVER (PARTITION BY customer_id)` hợp hơn `GROUP BY customer_id`?",
        options: [
          "Vì GROUP BY không tính được tổng của kiểu numeric",
          "Vì window function giữ nguyên từng dòng đơn hàng",
          "Vì window function luôn chạy nhanh hơn GROUP BY",
          "Vì GROUP BY không dùng chung được với WHERE"
        ],
        answer: 1,
        explain: "GROUP BY gộp mọi đơn của một khách thành một dòng, mất chi tiết từng đơn. Window function tính trên nhóm mà vẫn trả về từng dòng. Tốc độ thì tuỳ dữ liệu, còn GROUP BY dùng chung với WHERE bình thường."
      }
    ]
  },

  "p04.m0.t2": {
    videos: [
      { id: "nPEHQz3EDt4", title: "Học SQL 08. Phân biệt Khóa Chính và Khóa Ngoại, Ràng buộc toàn vẹn Dữ liệu | Tự học câu lệnh SQL", channel: "TITV", lang: "vi", minutes: 45, embed: true }
    ],
    sections: [
      {
        h: "Vì sao để database giữ ràng buộc?",
        p: [
          "Code ứng dụng có thể kiểm tra dữ liệu, nhưng nó không phải hàng rào cuối cùng. Một script migration, một admin chạy SQL tay, hay hai request đồng thời vượt qua cùng một lần kiểm tra \"email đã tồn tại chưa\" đều có thể đưa dữ liệu sai vào.",
          "Ràng buộc (constraint) trong database được kiểm tra cho mọi câu lệnh ghi, bất kể đến từ đâu, và an toàn khi chạy đồng thời. Validation ở tầng API giúp trả lỗi thân thiện; constraint trong DB đảm bảo tính toàn vẹn. Bạn cần cả hai."
        ]
      },
      {
        h: "Các loại ràng buộc chính",
        p: [
          "Đặt tên constraint rõ ràng (ví dụ `customers_email_key`) giúp bạn đổi lỗi từ DB thành thông báo cho người dùng. Mỗi loại vi phạm có mã SQLSTATE riêng, driver `pg` để trong `err.code`: UNIQUE là `23505`, CHECK là `23514`, NOT NULL là `23502`. Khoá ngoại có hai mã: `23503` cho FK thường, và từ PostgreSQL 18 là `23001` khi FK khai báo `ON DELETE RESTRICT`. Code chỉ bắt `23503` sẽ trả 500 khi xoá khách còn đơn."
        ],
        list: [
          "`PRIMARY KEY`: định danh duy nhất mỗi dòng, ngầm định NOT NULL + UNIQUE và tự tạo index.",
          "`FOREIGN KEY`: giá trị phải tồn tại ở bảng được tham chiếu. Postgres KHÔNG tự tạo index cho cột FK ở bảng con, bạn nên tự tạo.",
          "`UNIQUE`: không cho trùng. Mặc định nhiều NULL không bị coi là trùng; từ PostgreSQL 15 có `UNIQUE NULLS NOT DISTINCT` nếu muốn coi NULL là bằng nhau.",
          "`CHECK`: biểu thức phải đúng, ví dụ `price >= 0` hoặc `end_at > start_at`.",
          "`NOT NULL`: cột bắt buộc có giá trị. Nên là mặc định trừ khi có lý do rõ ràng để cho phép NULL."
        ],
        code: {
          lang: "sql",
          file: "constraints.sql",
          src: `-- Chạy trên schema shop. Từng câu dưới đây bị từ chối, xem mã lỗi:
INSERT INTO customers (full_name, email) VALUES ('Người khác', 'an@example.com');
-- LỖI 23505 customers_email_key
INSERT INTO orders (customer_id, total) VALUES (999, 100000);
-- LỖI 23503 không có khách 999
UPDATE products SET stock = stock - 5 WHERE id = 7;
-- LỖI 23514 products_stock_check: kho chỉ còn 1
DELETE FROM customers WHERE id = 1;
-- LỖI 23001 (bản 17 trở về trước: 23503): khách còn đơn, FK là RESTRICT

-- Thêm ràng buộc cho bảng đã có: đặt tên để sau này nhận ra trong log
ALTER TABLE orders ADD CONSTRAINT orders_total_max CHECK (total <= 500000000);

-- FK không tự có index: tạo để JOIN và để xoá dòng cha không phải quét cả bảng con
CREATE INDEX orders_customer_id_idx ON orders (customer_id);
CREATE INDEX order_items_product_id_idx ON order_items (product_id);`
        }
      },
      {
        h: "Chọn hành vi ON DELETE",
        p: [
          "Khi xoá dòng cha, FK quyết định số phận dòng con. `RESTRICT`/`NO ACTION` (mặc định là NO ACTION) chặn xoá nếu còn con. `CASCADE` xoá luôn con, hợp với quan hệ \"sở hữu\" như order → order_items. `SET NULL` giữ con nhưng bỏ liên kết, hợp với bài viết khi tác giả rời đi.",
          "Cân nhắc kỹ với `CASCADE`: xoá một khách có thể kéo theo hàng nghìn dòng ở nhiều bảng. Schema shop chọn `orders → order_items` là CASCADE vì dòng hàng không có nghĩa khi mất đơn, còn `customers → orders` là RESTRICT vì đơn hàng là chứng từ, muốn “xoá” khách thì đánh dấu ngừng hoạt động."
        ]
      },
      {
        h: "Đổi mã lỗi thành thông báo cho người dùng",
        p: [
          "Để constraint chặn rồi mà API trả 500 thì người dùng không biết sửa gì. Bắt lỗi ở một chỗ, tra theo tên constraint, trả đúng mã HTTP."
        ],
        code: {
          lang: "typescript",
          file: "db-errors.ts",
          src: `import { DatabaseError } from 'pg';

const MESSAGES: Record<string, { status: number; detail: string }> = {
  customers_email_key: { status: 409, detail: 'Email này đã được đăng ký.' },
  products_stock_check: { status: 409, detail: 'Sản phẩm không đủ hàng.' },
};

export function toHttpError(err: unknown): { status: number; detail: string } | null {
  if (!(err instanceof DatabaseError)) return null;
  if (err.constraint && MESSAGES[err.constraint]) return MESSAGES[err.constraint];
  if (err.code === '23503' || err.code === '23001') {
    return { status: 409, detail: 'Dữ liệu đang được nơi khác dùng hoặc không tồn tại.' };
  }
  return null; // lỗi lạ: để middleware chung trả 500 và ghi log
}`
        }
      }
    ],
    summary: [
      "Constraint là hàng rào cuối cùng, được kiểm tra với mọi lệnh ghi và an toàn khi đồng thời.",
      "PK, FK, UNIQUE, CHECK, NOT NULL: dùng đủ để DB từ chối dữ liệu sai.",
      "Postgres không tự tạo index cho cột FK ở bảng con; hãy tự tạo.",
      "ON DELETE CASCADE cho quan hệ sở hữu, RESTRICT cho dữ liệu quan trọng, SET NULL cho liên kết tùy chọn."
    ],
    pitfalls: [
      "Chỉ kiểm tra trùng email ở code (SELECT rồi INSERT): hai request đồng thời vẫn tạo hai bản ghi. Dựa vào UNIQUE constraint và bắt lỗi `23505`.",
      "Dùng `ON DELETE CASCADE` tràn lan khiến một lệnh xoá nhầm lan ra cả hệ thống. Chỉ dùng cho quan hệ cha-con thật sự.",
      "Quên index trên cột FK làm JOIN chậm và mỗi lần xoá dòng cha phải quét toàn bảng con."
    ],
    quiz: [
      {
        q: "Form đăng ký đã `SELECT` kiểm tra email trước khi `INSERT`, nhưng bảng vẫn có hai tài khoản cùng email, tạo cách nhau 3 ms. Vì sao?",
        options: [
          "Vì SELECT trong code không thấy được email viết hoa",
          "Vì PostgreSQL bỏ qua dòng mới khi bảng quá lớn",
          "Vì hai request cùng qua bước kiểm tra trước khi ghi",
          "Vì kết nối thứ hai đọc từ một bản sao bị trễ"
        ],
        answer: 2,
        explain: "Cả hai request thấy email chưa có rồi cùng ghi. UNIQUE được kiểm tra ngay lúc ghi nên một trong hai sẽ nhận 23505. Viết hoa hay bản sao trễ cũng gây trùng được, nhưng khoảng cách 3 ms chỉ rõ đây là hai request chạy song song."
      },
      {
        q: "Xoá một đơn nháp thì các dòng hàng của đơn đó phải mất theo. Khoá ngoại `order_items.order_id` nên khai báo gì?",
        options: ["ON DELETE SET NULL", "ON DELETE RESTRICT", "ON DELETE NO ACTION", "ON DELETE CASCADE"],
        answer: 3,
        explain: "Dòng hàng thuộc hẳn về đơn nên CASCADE là hợp. RESTRICT và NO ACTION bắt xoá dòng hàng trước. SET NULL thì lỗi, vì `order_id` nằm trong khoá chính nên không được NULL."
      },
      {
        q: "Bảng `order_items` 5 triệu dòng có FK `product_id`. Xoá một sản phẩm chưa ai mua mà mất 2 giây. Vì sao?",
        options: [
          "Cột FK ở bảng con chưa có index nên phải quét cả bảng",
          "PostgreSQL xây lại toàn bộ index mỗi khi có lệnh DELETE",
          "Khoá ngoại khoá toàn bộ hai bảng cho tới lúc xoá xong",
          "Sản phẩm có tên dài nên việc so sánh chuỗi mất nhiều thời gian"
        ],
        answer: 0,
        explain: "PostgreSQL phải tìm xem còn dòng con nào trỏ tới sản phẩm. FK không tự tạo index ở bảng con, nên việc tìm đó là quét 5 triệu dòng. Thêm index trên `product_id` là hết. FK chỉ khoá dòng liên quan, không khoá cả bảng."
      }
    ]
  },

  "p04.m0.t3": {
    videos: [
      { id: "oWF5jTFBSHw", title: "Tips for handling timezones in Postgres", channel: "Aaron Francis", lang: "en", minutes: 14, embed: true }
    ],
    sections: [
      {
        h: "Chọn kiểu dữ liệu là quyết định dài hạn",
        p: [
          "Đổi kiểu cột trên bảng hàng chục triệu dòng thường phải viết lại toàn bộ bảng và khoá lâu. Vì vậy chọn đúng kiểu từ đầu rẻ hơn rất nhiều so với sửa sau.",
          "Nguyên tắc chung: dùng kiểu mô tả đúng ý nghĩa dữ liệu, để DB kiểm tra giúp bạn. Ngày giờ lưu bằng kiểu thời gian chứ không phải chuỗi, tiền lưu bằng số chính xác chứ không phải số thực."
        ]
      },
      {
        h: "Những lựa chọn quan trọng",
        p: [
          "Dưới đây là các lựa chọn bạn sẽ gặp trong hầu hết dự án backend, kèm lý do nên hoặc không nên dùng."
        ],
        list: [
          "Khoá chính: `bigint GENERATED ALWAYS AS IDENTITY` gọn và nhanh. `uuid` hợp khi cần sinh ID ở client hoặc không muốn lộ số lượng bản ghi. PostgreSQL 18 có hàm `uuidv7()` sinh UUID có thứ tự thời gian, chèn vào B-tree tốt hơn UUID v4 ngẫu nhiên (`gen_random_uuid()`, hoặc alias mới `uuidv4()`). Đánh đổi: 48 bit đầu của UUID v7 là timestamp, nên ai thấy ID cũng biết bản ghi được tạo lúc nào; nếu điều đó nhạy cảm, dùng v4 cho ID công khai.",
          "Thời gian: dùng `timestamptz`. Postgres lưu nội bộ theo UTC và chuyển đổi theo `TimeZone` của session khi hiển thị. `timestamp` (không tz) chỉ lưu \"giờ đồng hồ\", dễ lệch khi server và người dùng khác múi giờ.",
          "Tiền: dùng `numeric(p, s)` hoặc lưu số nguyên đơn vị nhỏ nhất (đồng, cent) bằng `bigint`. Không dùng `real`/`double precision` vì số thực nhị phân không biểu diễn chính xác 0.1.",
          "Chuỗi: `text` và `varchar(n)` có hiệu năng như nhau trong Postgres. Dùng `text` kèm CHECK độ dài nếu cần giới hạn.",
          "`jsonb`: lưu JSON dạng nhị phân, hỗ trợ toán tử và GIN index. Hợp với thuộc tính linh hoạt, không thay thế cho cột có cấu trúc rõ.",
          "`enum`: gọn và an toàn kiểu. Thêm giá trị (`ALTER TYPE ... ADD VALUE`) và đổi tên (`RENAME VALUE`) đều là một lệnh, nhưng không có lệnh xoá giá trị: phải tạo type mới rồi chuyển cột sang. Nhiều đội chọn `text + CHECK` hoặc bảng tra cứu cho linh hoạt.",
          "Array (`text[]`): tiện cho danh sách nhỏ như tags, nhưng nếu cần JOIN hay ràng buộc FK thì nên tách bảng."
        ]
      },
      {
        h: "Ví dụ thực tế",
        p: [
          "Shop muốn lưu thêm nhãn và thuộc tính riêng cho từng loại hàng (màu, thời gian bảo hành). Thêm hai cột vào `products` rồi chú ý cách viết điều kiện: chỉ toán tử `@>` (chứa) mới dùng được GIN index. `'bluetooth' = ANY (tags)` và `attributes->>'color' = 'black'` cho cùng kết quả nhưng quét cả bảng."
        ],
        code: {
          lang: "sql",
          file: "types.sql",
          src: `ALTER TABLE products
  ADD COLUMN tags       text[] NOT NULL DEFAULT '{}',
  ADD COLUMN attributes jsonb  NOT NULL DEFAULT '{}';

UPDATE products
SET tags = '{audio,bluetooth}', attributes = '{"color": "black", "warranty_months": 12}'
WHERE id IN (1, 6);

CREATE INDEX products_attributes_gin ON products USING gin (attributes);
CREATE INDEX products_tags_gin ON products USING gin (tags);

-- Viết bằng @> thì dùng được GIN
SELECT name, attributes->>'color' AS color
FROM products
WHERE attributes @> '{"color": "black"}'
  AND tags @> ARRAY['bluetooth'];

-- Muốn lọc bằng ->> thì cần index trên đúng biểu thức đó
CREATE INDEX products_color_idx ON products ((attributes->>'color'));

-- Hiển thị theo giờ Việt Nam
SELECT id, created_at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS gio_vn FROM orders;

-- Vì sao không dùng float cho tiền
SELECT 0.1::float8 + 0.2::float8 = 0.3::float8 AS float_ok,   -- false
       0.1::numeric + 0.2::numeric = 0.3::numeric AS numeric_ok; -- true

-- UUID v7 (từ PostgreSQL 18): Task API ở các chương khác dùng kiểu id này
SELECT uuidv7();`
        }
      },
      {
        h: "Tiền đi từ PostgreSQL sang JavaScript thì thành chuỗi",
        p: [
          "Driver `pg` trả `numeric`, `bigint`, và cả `count(*)`, `sum(...)` về dạng string, vì `number` của JavaScript không giữ đúng số lớn hơn 2^53 và số thập phân. Đây là chủ ý, không phải lỗi. Nhưng cộng hai giá trị đó bằng `+` thì ra nối chuỗi: `'19.90' + '5.00'` là `'19.905.00'`.",
          "Theo thứ tự nên chọn: để SQL cộng sẵn rồi trả string cho client; cần tính trong code thì đổi sang số nguyên đơn vị nhỏ nhất bằng `BigInt`, hoặc dùng thư viện decimal. Chỉ dùng `Number()` cho giá trị chắc chắn nhỏ, như `count(*)` của một trang."
        ],
        code: {
          lang: "typescript",
          file: "money.ts",
          src: `const { rows } = await pool.query(
  'SELECT qty, price, qty * price AS line_total FROM order_items WHERE order_id = $1', [7]);
// rows[0] = { qty: 1, price: '490000.00', line_total: '490000.00' }  <- price là string

const wrong = rows.reduce((s, r) => s + r.line_total, 0); // '0490000.0035000.00'

// Đúng: để database cộng, giữ nguyên string khi trả JSON
const { rows: [sum] } = await pool.query(
  'SELECT COALESCE(SUM(qty * price), 0) AS total FROM order_items WHERE order_id = $1', [7]);
// sum.total = '525000.00'`
        }
      }
    ],
    summary: [
      "Dùng `timestamptz` cho mọi mốc thời gian; Postgres lưu theo UTC.",
      "Tiền dùng `numeric` hoặc số nguyên đơn vị nhỏ nhất, không bao giờ dùng float.",
      "`uuidv7()` (PostgreSQL 18) cho UUID có thứ tự, thân thiện với index hơn UUID v4.",
      "`jsonb` cho thuộc tính linh hoạt, kèm GIN index; đừng biến mọi thứ thành JSON.",
      "`text` và `varchar(n)` hiệu năng như nhau; enum thêm và đổi tên giá trị dễ, xoá thì phải tạo type mới.",
      "`pg` trả `numeric`, `bigint`, `count`, `sum` về dạng string: tính trong SQL hoặc dùng BigInt."
    ],
    pitfalls: [
      "Lưu thời gian bằng `timestamp` không tz rồi server đổi múi giờ, dữ liệu lệch 7 tiếng. Luôn dùng `timestamptz`.",
      "Dùng `double precision` cho số dư ví, cộng dồn sai lệch từng đồng. Dùng `numeric` hoặc `bigint`.",
      "Nhét toàn bộ dữ liệu vào một cột `jsonb` để \"khỏi migration\": mất ràng buộc, khó truy vấn, khó index. Chỉ dùng jsonb cho phần thật sự linh hoạt.",
      "Cộng tiền bằng `+` hoặc `reduce` trên kết quả của `pg`: ra chuỗi dài như `0490000.0035000.00`, hoặc `NaN` khi định dạng. Nhân bằng `*` thì JavaScript tự ép kiểu nên trông đúng, tới số lớn mới lệch."
    ],
    quiz: [
      {
        q: "Cột `total` của đơn hàng nên dùng kiểu nào để cộng một triệu đơn vẫn khớp sổ kế toán từng đồng?",
        options: ["real", "numeric(14,2)", "double precision", "text"],
        answer: 1,
        explain: "numeric tính thập phân chính xác. real và double precision là số thực nhị phân, sai số nhỏ cộng dồn một triệu lần thành lệch thật. text thì không cộng được và nhận cả giá trị rác."
      },
      {
        q: "Server chuyển từ múi giờ Việt Nam sang UTC, các mốc giờ cũ bỗng lệch 7 tiếng. Cột thời gian đang là kiểu gì, và đúng ra phải là gì?",
        options: [
          "Đang là `timestamptz`, đúng ra phải là `timestamp`",
          "Đang là `timestamptz`, cần lưu kèm tên múi giờ",
          "Đang là `timestamp`, đúng ra phải là `timestamptz`",
          "Đang là `date`, đúng ra phải là `timestamp`"
        ],
        answer: 2,
        explain: "`timestamp` chỉ lưu giờ đồng hồ, không biết đó là giờ ở đâu, nên đổi múi giờ là hiểu sai. `timestamptz` quy về UTC lúc lưu và đổi theo TimeZone lúc hiển thị. Nó không lưu tên múi giờ gốc, và cũng không cần."
      },
      {
        q: "Bảng sự kiện ghi 5.000 dòng mỗi giây, khoá chính UUID v4 làm index phình và ghi chậm dần. Đổi sang UUID v7 giúp gì?",
        options: [
          "UUID v7 chỉ dài 64 bit nên index nhỏ còn một nửa",
          "UUID v7 được nén sẵn khi PostgreSQL ghi xuống đĩa",
          "UUID v7 không bao giờ trùng, còn v4 thỉnh thoảng trùng",
          "UUID v7 tăng theo thời gian nên dòng mới nằm cuối index"
        ],
        answer: 3,
        explain: "Giá trị tăng dần được chèn vào trang cuối của B-tree, ít phải tách trang rải rác như v4 ngẫu nhiên. Cả hai đều 128 bit và xác suất trùng đều cực nhỏ. Đổi lại, nhìn v7 là biết bản ghi tạo lúc nào."
      }
    ]
  },

  "p04.m0.t4": {
    sections: [
      {
        h: "View: đặt tên cho truy vấn",
        p: [
          "View là một truy vấn được lưu với một cái tên. Mỗi lần bạn `SELECT` từ view, Postgres thực chất chạy truy vấn gốc. View hữu ích để đơn giản hoá báo cáo, hoặc chỉ lộ một số cột cho một role chỉ đọc.",
          "Materialized view thì khác: nó lưu kết quả xuống đĩa và chỉ cập nhật khi bạn chạy `REFRESH MATERIALIZED VIEW`. Phù hợp cho dashboard tổng hợp nặng, chấp nhận dữ liệu trễ vài phút. Dùng `REFRESH ... CONCURRENTLY` (cần một UNIQUE index trên view) để không chặn người đọc trong lúc refresh."
        ],
        code: {
          lang: "sql",
          file: "views.sql",
          src: `CREATE MATERIALIZED VIEW daily_revenue AS
SELECT (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day,
       SUM(total) AS revenue,
       COUNT(*)   AS orders
FROM orders
WHERE status = 'paid'
GROUP BY 1;

CREATE UNIQUE INDEX daily_revenue_day_idx ON daily_revenue (day);

SELECT * FROM daily_revenue ORDER BY day;

-- Chạy định kỳ bằng cron/job scheduler
REFRESH MATERIALIZED VIEW CONCURRENTLY daily_revenue;`
        }
      },
      {
        h: "Function và Trigger",
        p: [
          "Function (viết bằng SQL hoặc PL/pgSQL) chạy ngay trong database, gần dữ liệu. Trigger gắn function vào sự kiện `INSERT`/`UPDATE`/`DELETE` và chạy tự động, cùng transaction với câu lệnh gây ra nó.",
          "Trường hợp dùng trigger hợp lý: tự cập nhật cột `updated_at`, ghi audit log mức thấp, duy trì cột `tsvector` cho full-text search. Đây là những việc kỹ thuật, không phụ thuộc nghiệp vụ, và phải đúng với mọi nguồn ghi.",
          "Trigger gán `NEW.updated_at` thì bảng phải có cột `updated_at`. Schema shop chưa có cột này nên câu đầu tiên là thêm cột. Quên bước đó, tạo trigger vẫn thành công, nhưng từ lúc ấy mọi `UPDATE orders` đều lỗi `42703: record \"new\" has no field \"updated_at\"`."
        ],
        code: {
          lang: "sql",
          file: "updated_at_trigger.sql",
          src: `ALTER TABLE orders ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER orders_set_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Thử ngay: cột phải đổi dù câu lệnh không nhắc tới nó
UPDATE orders SET status = 'paid' WHERE id = 6 RETURNING id, status, updated_at;`
        }
      },
      {
        h: "Vì sao nên dùng có chừng mực?",
        p: [
          "Khi logic nghiệp vụ (tính khuyến mãi, gửi thông báo, trừ điểm thưởng) nằm trong trigger, đồng đội đọc code TypeScript sẽ không thấy nó. Một lệnh `UPDATE` đơn giản bỗng chậm vì trigger chạy ngầm, và bug rất khó lần ra.",
          "Code trong DB cũng khó test đơn vị, khó review, khó version hoá và khó scale ngang hơn code ứng dụng. Quy tắc thực dụng: logic nghiệp vụ đặt ở service layer; DB lo toàn vẹn dữ liệu (constraint) và vài việc kỹ thuật lặp lại. Nếu dùng trigger/function, hãy đưa chúng vào migration để có lịch sử trong git."
        ]
      }
    ],
    summary: [
      "View là truy vấn có tên, chạy lại mỗi lần đọc; materialized view lưu kết quả và cần REFRESH.",
      "`REFRESH MATERIALIZED VIEW CONCURRENTLY` không chặn đọc nhưng cần UNIQUE index.",
      "Trigger chạy trong cùng transaction với lệnh gây ra nó; hợp với `updated_at`, audit, tsvector.",
      "Không giấu nghiệp vụ trong trigger/function; mọi object DB phải nằm trong migration."
    ],
    pitfalls: [
      "Đặt logic gửi email hay gọi API ngoài trong trigger: transaction dài, khó retry, lỗi khó hiểu. Hãy dùng outbox pattern hoặc xử lý ở tầng ứng dụng.",
      "Tạo function/trigger bằng tay trên production mà không có migration: môi trường khác nhau, không ai biết nó tồn tại.",
      "Quên refresh materialized view nên dashboard hiện số liệu cũ mà không ai nhận ra. Hãy lập lịch và giám sát thời điểm refresh.",
      "Tạo trigger xong không thử một câu `UPDATE`: function plpgsql chỉ bị kiểm tra khi chạy, nên sai tên cột tới lúc có người dùng thật mới lộ ra."
    ],
    quiz: [
      {
        q: "Dashboard đọc materialized view `daily_revenue`. Sáng nay có 40 đơn mới nhưng số trên dashboard vẫn như tối qua. Vì sao?",
        options: [
          "Vì chưa ai chạy REFRESH, view đang giữ kết quả cũ",
          "Vì materialized view chỉ đếm đơn của ngày hôm trước",
          "Vì view thiếu index nên không thấy các dòng mới",
          "Vì transaction của 40 đơn mới chưa được commit"
        ],
        answer: 0,
        explain: "Materialized view là ảnh chụp, chỉ mới khi REFRESH. View thường thì chạy lại truy vấn mỗi lần đọc nên luôn mới. Index chỉ ảnh hưởng tốc độ và việc REFRESH CONCURRENTLY."
      },
      {
        q: "Việc nào hợp lý để làm bằng trigger?",
        options: [
          "Tính giá khuyến mãi theo từng chiến dịch",
          "Tự cập nhật cột updated_at khi dòng đổi",
          "Gửi email xác nhận khi có đơn hàng mới",
          "Gọi API cổng thanh toán khi đơn được tạo"
        ],
        answer: 1,
        explain: "updated_at là việc kỹ thuật, đơn giản và phải đúng với mọi nguồn ghi. Khuyến mãi là nghiệp vụ hay đổi, giấu trong DB thì người đọc code không thấy. Email và API ngoài là việc chờ mạng, để trong transaction sẽ giữ khoá và không rút lại được khi rollback."
      },
      {
        q: "Trigger ghi audit log bị lỗi vì bảng audit thiếu cột. Lệnh `UPDATE orders` gây ra trigger thì sao?",
        options: [
          "UPDATE vẫn thành công, chỉ mất dòng audit log",
          "UPDATE thành công, trigger được chạy lại sau đó",
          "UPDATE bị huỷ theo, vì cùng một transaction",
          "UPDATE treo cho tới khi có người sửa trigger"
        ],
        answer: 2,
        explain: "Trigger chạy trong cùng transaction với câu lệnh gây ra nó, nên lỗi của trigger huỷ cả câu UPDATE. Đó cũng là lý do trigger chậm làm chậm mọi lệnh ghi."
      }
    ]
  },

  "p04.m0.t5": {
    sections: [
      {
        h: "Chạy PostgreSQL bằng một lệnh",
        p: [
          "Bạn cần một PostgreSQL để gõ SQL. Cách ít rắc rối nhất là Docker: một lệnh, không đụng gì tới máy, xoá đi là sạch. Cả chương dùng PostgreSQL 18.",
          "Tham số `-p 5432:5432` mở cổng ra máy bạn, `-v shop-data:...` giữ dữ liệu khi container bị xoá. Từ bản 18, image chính thức đặt dữ liệu dưới `/var/lib/postgresql` (bản 17 trở về trước là `/var/lib/postgresql/data`), nên chép lệnh cũ trên mạng sang bản 18 dễ mount nhầm chỗ."
        ],
        list: [
          "Không có Docker: cài thẳng từ postgresql.org/download (Windows có bộ cài, macOS có `brew install postgresql@18`, Linux dùng kho apt/dnf của PGDG). Cài xong có sẵn lệnh `psql`.",
          "Không cài được gì: các bài tập SQL trên trang này chạy PostgreSQL thật ngay trong trình duyệt (PGlite, PostgreSQL biên dịch sang WebAssembly). Bạn vẫn làm được hết bài tập của chương, chỉ thiếu phần thực hành cần nhiều kết nối cùng lúc.",
          "Chuỗi kết nối cho ứng dụng: `DATABASE_URL=postgres://postgres:devpass@localhost:5432/shop`, đọc là `postgres://người_dùng:mật_khẩu@máy:cổng/tên_database`."
        ],
        code: {
          lang: "bash",
          file: "Terminal",
          src: `docker run -d --name shop-db \\
  -e POSTGRES_PASSWORD=devpass -e POSTGRES_DB=shop \\
  -p 5432:5432 -v shop-data:/var/lib/postgresql \\
  postgres:18

# Mở psql, chương trình dòng lệnh của PostgreSQL
docker exec -it shop-db psql -U postgres -d shop

# Khi cần dừng, chạy lại, hoặc xoá sạch để làm lại từ đầu
docker stop shop-db
docker start shop-db
docker rm -f shop-db && docker volume rm shop-data`
        }
      },
      {
        h: "psql: vài lệnh đủ dùng",
        p: [
          "Trong `psql` có hai loại lệnh. Câu SQL phải kết thúc bằng dấu `;`. Lệnh riêng của psql bắt đầu bằng `\\` và không cần `;`.",
          "Dấu nhắc cho biết psql đang chờ gì: `shop=#` là sẵn sàng, `shop-#` là câu lệnh chưa có `;`, `shop'#` là bạn quên đóng nháy đơn. Gõ `\\r` để bỏ câu đang gõ dở."
        ],
        list: [
          "`\\dt`: liệt kê bảng. `\\d orders`: cột, index, ràng buộc của bảng `orders`.",
          "`\\x`: bật/tắt kiểu hiển thị dọc, dễ đọc khi bảng nhiều cột.",
          "`\\timing`: in thời gian chạy từng câu.",
          "`\\i duong/dan/file.sql`: chạy một file SQL. `\\q`: thoát."
        ]
      },
      {
        h: "Bảng, dòng, cột và schema shop",
        p: [
          "Bảng (table) giống một sheet có cột cố định: mỗi cột (column) có tên và kiểu, mỗi dòng (row) là một bản ghi. `id` là khoá chính, dùng để chỉ đúng một dòng. `orders.customer_id` chứa `id` của một dòng bên `customers`: đó là cách hai bảng liên kết với nhau (khoá ngoại).",
          "Lưu đoạn dưới thành `shop.sql`. Mọi ví dụ SQL trong chương đều chạy được trên bốn bảng này. Bài nào thêm cột hay bảng riêng thì ghi rõ trong bài. Trước khi sang bài mới, chạy lại `shop.sql` là về đúng trạng thái ban đầu."
        ],
        code: {
          lang: "sql",
          file: "shop.sql",
          src: `-- Schema shop dùng cho cả chương. Chạy lại file này lúc nào cũng về trạng thái ban đầu.
-- CẢNH BÁO: hai dòng đầu xoá sạch schema public, chỉ chạy trên database để học.
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;

CREATE TABLE customers (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name  text NOT NULL,
  email      text NOT NULL CONSTRAINT customers_email_key UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE products (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  text NOT NULL,
  price numeric(12,2) NOT NULL CHECK (price >= 0),
  stock int NOT NULL DEFAULT 0 CONSTRAINT products_stock_check CHECK (stock >= 0)
);
CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
  total       numeric(12,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE order_items (
  order_id   bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id bigint NOT NULL REFERENCES products(id),
  qty        int NOT NULL CHECK (qty > 0),
  price      numeric(12,2) NOT NULL CHECK (price >= 0),  -- giá lúc mua
  PRIMARY KEY (order_id, product_id)
);

INSERT INTO customers (full_name, email) VALUES
  ('Nguyễn Văn An', 'an@example.com'), ('Trần Thị Bình', 'binh@example.com'),
  ('Lê Hoàng Chi', 'chi@example.com'), ('Phạm Quốc Dũng', 'dung@example.com'),
  ('Vũ Thu Hà', 'ha@example.com');
INSERT INTO products (name, price, stock) VALUES
  ('Tai nghe chụp tai Sony WH-1000XM6', 8990000, 10), ('Tai nghe có dây Apple EarPods', 490000, 120),
  ('Bàn phím cơ Keychron K2', 2190000, 25), ('Chuột Logitech MX Master 3S', 2490000, 3),
  ('Que ngoáy tai silicon', 35000, 500), ('Loa Bluetooth JBL Go 4', 1190000, 0),
  ('Điện thoại Pixel 10 (flash sale)', 17990000, 1);
INSERT INTO orders (customer_id, status, total, created_at) VALUES
  (1, 'paid',      8990000, '2026-01-15 09:00+07'), (2, 'paid',       980000, '2026-01-20 20:30+07'),
  (1, 'paid',      2190000, '2026-02-10 11:15+07'), (3, 'cancelled', 2490000, '2026-02-14 08:00+07'),
  (2, 'paid',      4980000, '2026-04-03 14:45+07'), (3, 'pending',   1190000, '2026-04-20 21:10+07'),
  (4, 'paid',       525000, '2026-05-02 10:05+07'), (1, 'paid',      2190000, '2025-12-31 23:30+07');
INSERT INTO order_items (order_id, product_id, qty, price) VALUES
  (1, 1, 1, 8990000), (2, 2, 2, 490000), (3, 3, 1, 2190000), (4, 4, 1, 2490000), (5, 4, 2, 2490000),
  (6, 6, 1, 1190000), (7, 2, 1, 490000), (7, 5, 1, 35000), (8, 3, 1, 2190000);`
        }
      },
      {
        h: "Nạp file và hỏi thử vài câu",
        p: [
          "`-v ON_ERROR_STOP=1` bắt psql dừng ở lỗi đầu tiên. Không có nó, psql in lỗi rồi chạy tiếp, cuối cùng bạn có một database thiếu bảng mà tưởng đã xong.",
          "`SELECT` chọn cột, `FROM` chọn bảng, `WHERE` lọc dòng, `ORDER BY` sắp xếp, `LIMIT` lấy số dòng tối đa. Không có `ORDER BY` thì PostgreSQL trả dòng theo thứ tự nào cũng được, kể cả khi hôm nay trông có vẻ đúng."
        ],
        code: {
          lang: "bash",
          file: "Terminal",
          src: `docker cp shop.sql shop-db:/tmp/shop.sql
docker exec shop-db psql -U postgres -d shop -v ON_ERROR_STOP=1 -f /tmp/shop.sql

docker exec shop-db psql -U postgres -d shop -c "SELECT id, name, stock FROM products WHERE stock < 5 ORDER BY stock, id"
#  id |               name               | stock
# ----+----------------------------------+-------
#   6 | Loa Bluetooth JBL Go 4           |     0
#   7 | Điện thoại Pixel 10 (flash sale) |     1
#   4 | Chuột Logitech MX Master 3S      |     3
# (3 rows)`
        }
      }
    ],
    summary: [
      "Một lệnh `docker run ... postgres:18` là có database để học; bài tập trên trang chạy PostgreSQL thật trong trình duyệt nên không bắt buộc cài.",
      "psql: câu SQL cần `;`, lệnh `\\d`, `\\dt`, `\\i`, `\\q` thì không.",
      "Bốn bảng `customers`, `products`, `orders`, `order_items` dùng cho cả chương; chạy lại `shop.sql` để về trạng thái ban đầu.",
      "Muốn có thứ tự thì phải viết `ORDER BY`."
    ],
    pitfalls: [
      "Cổng 5432 đã có PostgreSQL khác trên máy: `docker run` báo `port is already allocated`, hoặc tệ hơn là ứng dụng nối nhầm vào bản cài sẵn và báo `password authentication failed`. Đổi sang `-p 5433:5432` và sửa cổng trong `DATABASE_URL`.",
      "Đổi `POSTGRES_PASSWORD` rồi chạy lại container mà mật khẩu mới không ăn: biến này chỉ có tác dụng lúc thư mục dữ liệu còn trống. Xoá volume, hoặc đổi bằng `ALTER USER postgres PASSWORD ...`.",
      "Gõ câu lệnh, bấm Enter, không thấy gì: dấu nhắc đang là `shop-#` vì thiếu `;`. Gõ `;` rồi Enter.",
      "Chạy `shop.sql` vào database có dữ liệu thật: hai dòng đầu xoá sạch schema `public`. Nhìn tên database ở dấu nhắc trước khi chạy."
    ],
    quiz: [
      {
        q: "Bạn gõ `SELECT * FROM products` rồi Enter, psql không in gì và dấu nhắc đổi thành `shop-#`. Chuyện gì đang xảy ra?",
        options: [
          "Bảng `products` chưa có dòng nào để in ra màn hình",
          "psql đang chờ phần còn lại vì chưa thấy dấu `;`",
          "Câu lệnh đang chạy ngầm, chờ một lúc sẽ có kết quả",
          "Kết nối đã đứt, phải thoát ra và mở lại psql"
        ],
        answer: 1,
        explain: "Dấu nhắc `shop-#` nghĩa là câu lệnh chưa kết thúc. Bảng rỗng thì psql vẫn in tên cột và `(0 rows)`. Câu lệnh đang chạy thì không có dấu nhắc nào hiện ra."
      },
      {
        q: "`docker logs shop-db` cho thấy database chạy bình thường, nhưng ứng dụng báo `password authentication failed for user \"postgres\"`. Máy bạn từng cài PostgreSQL bằng bộ cài. Kiểm tra gì trước?",
        options: [
          "Ứng dụng có nối nhầm vào bản cài sẵn ở cổng 5432 không",
          "Tăng thời gian chờ kết nối của ứng dụng lên 30 giây",
          "Tạo lại bảng trong database vì schema có thể đã hỏng",
          "Tắt mật khẩu của database để ứng dụng kết nối được"
        ],
        answer: 0,
        explain: "Lỗi mật khẩu nghĩa là đã nối tới một PostgreSQL nào đó, chỉ là không đúng cái bạn nghĩ. Hai bản cùng dùng cổng 5432 là nguyên nhân hay gặp. Chờ lâu hơn hay tạo lại bảng không liên quan tới xác thực, còn tắt mật khẩu chỉ che vấn đề đi."
      },
      {
        q: "Vì sao nên chạy file SQL với `-v ON_ERROR_STOP=1`?",
        options: [
          "Để psql tự sửa câu lệnh bị lỗi rồi chạy tiếp cho hết",
          "Để cả file chạy trong một transaction và tự rollback",
          "Để psql dừng ở lỗi đầu tiên và thoát với mã khác 0",
          "Để psql bỏ qua những bảng đã tồn tại từ lần trước"
        ],
        answer: 2,
        explain: "Mặc định psql in lỗi rồi chạy câu kế tiếp, nên script CI vẫn “xanh” dù thiếu bảng. ON_ERROR_STOP làm psql dừng và trả mã thoát 3. Nó không tạo transaction: muốn tất cả hoặc không gì thì thêm `--single-transaction`."
      }
    ]
  },

  "p04.m0.t6": {
    sections: [
      {
        h: "INSERT và RETURNING",
        p: [
          "`INSERT INTO bảng (cột...) VALUES (giá trị...)` thêm dòng. Luôn ghi tên cột: thiếu tên cột thì hôm nào bảng có thêm cột mới, câu lệnh hỏng hoặc ghi lệch cột.",
          "API tạo khách hàng cần trả về `id` vừa sinh. Đừng `SELECT max(id)`: người khác có thể vừa chèn thêm một dòng. `RETURNING` trả về chính những dòng câu lệnh vừa ghi, trong cùng một lượt đi về.",
          "`INSERT ... SELECT` chèn kết quả của một truy vấn, dùng khi chép dữ liệu giữa hai bảng hoặc sinh dữ liệu mẫu."
        ],
        code: {
          lang: "sql",
          file: "insert.sql",
          src: `INSERT INTO customers (full_name, email)
VALUES ('Đỗ Minh Khoa', 'khoa@example.com')
RETURNING id, created_at;

-- Nhiều dòng trong một câu: nhanh hơn hẳn nhiều câu một dòng
INSERT INTO products (name, price, stock) VALUES
  ('Hub USB-C 7 cổng', 690000, 40),
  ('Giá đỡ laptop nhôm', 320000, 60)
RETURNING id, name;

-- Chép từ truy vấn: lưu lại các đơn đã huỷ
CREATE TABLE cancelled_orders AS SELECT * FROM orders WITH NO DATA;
INSERT INTO cancelled_orders SELECT * FROM orders WHERE status = 'cancelled';`
        }
      },
      {
        h: "UPDATE và DELETE: WHERE quyết định tất cả",
        p: [
          "`UPDATE products SET price = 0` không có `WHERE` sửa mọi dòng, không hỏi lại. Tập thói quen: viết `SELECT` với đúng điều kiện đó trước, đếm số dòng, rồi mới đổi thành `UPDATE`. Khi sửa tay trên dữ liệu thật, bọc trong `BEGIN` để còn `ROLLBACK` được.",
          "Vế phải của `SET` tính trên giá trị hiện tại của dòng: `stock = stock - 2` là phép trừ do database làm, không phải ứng dụng đọc ra, trừ, rồi ghi lại. Khác biệt này quyết định chuyện bán vượt kho ở phần Transaction.",
          "Ví dụ thật: huỷ một đơn thì phải trả hàng về kho. `UPDATE ... FROM` lấy số lượng từ bảng khác. Ứng dụng đọc số dòng bị ảnh hưởng (`UPDATE 1`, hoặc `rowCount` trong driver `pg`): bằng 0 nghĩa là không dòng nào khớp, API nên trả 404 hoặc 409 chứ không phải 200."
        ],
        code: {
          lang: "sql",
          file: "update_delete.sql",
          src: `BEGIN;
SELECT id, status FROM orders WHERE id = 6 AND status = 'pending';  -- xem trước: 1 dòng

UPDATE orders SET status = 'cancelled'
WHERE id = 6 AND status = 'pending'   -- đơn đã trả tiền thì không khớp, 0 dòng
RETURNING id, status;

-- Trả hàng của đơn 6 về kho
UPDATE products p
SET stock = p.stock + oi.qty
FROM order_items oi
WHERE oi.order_id = 6 AND oi.product_id = p.id
RETURNING p.id, p.stock;
COMMIT;

-- Xoá khách chưa từng có đơn. Khách đang có đơn thì khoá ngoại chặn lại
DELETE FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)
RETURNING c.id, c.email;`
        }
      },
      {
        h: "Upsert: có thì sửa, chưa có thì thêm",
        p: [
          "Đồng bộ khách hàng từ file CSV của phòng kinh doanh mỗi đêm: khách mới thì thêm, khách cũ thì cập nhật tên. Viết `SELECT` rồi `if` rồi `INSERT` sẽ lỗi khi hai tiến trình cùng chạy. `INSERT ... ON CONFLICT` làm cả hai việc trong một câu nguyên tử.",
          "Trong ngoặc của `ON CONFLICT (email)` phải là cột có ràng buộc UNIQUE hoặc PRIMARY KEY. `EXCLUDED` là dòng bạn vừa định chèn. Thêm `WHERE` ở cuối để không ghi lại những dòng không đổi gì: mỗi lần ghi thừa vẫn tạo ra một phiên bản dòng mới trên đĩa."
        ],
        list: [
          "`DO UPDATE SET ... = EXCLUDED...`: đã có thì cập nhật. `RETURNING` trả cả dòng chèn lẫn dòng sửa.",
          "`DO NOTHING`: đã có thì bỏ qua. Dòng bị bỏ qua không xuất hiện trong `RETURNING`."
        ],
        code: {
          lang: "sql",
          file: "upsert.sql",
          src: `INSERT INTO customers (full_name, email) VALUES
  ('Nguyễn Văn An (VIP)', 'an@example.com'),   -- đã có: sửa tên
  ('Hồ Bảo Ngọc', 'ngoc@example.com')          -- chưa có: thêm mới
ON CONFLICT (email) DO UPDATE
SET full_name = EXCLUDED.full_name
WHERE customers.full_name IS DISTINCT FROM EXCLUDED.full_name
RETURNING id, full_name;

-- Cột không có UNIQUE thì không upsert được
INSERT INTO products (name, price) VALUES ('Loa Bluetooth JBL Go 4', 990000)
ON CONFLICT (name) DO NOTHING;  -- LỖI 42P10: không có ràng buộc UNIQUE nào khớp`
        }
      }
    ],
    summary: [
      "`RETURNING` trả về dòng vừa ghi, khỏi cần `SELECT max(id)`.",
      "`UPDATE`/`DELETE` thiếu `WHERE` là sửa hoặc xoá cả bảng; chạy `SELECT` cùng điều kiện trước.",
      "Số dòng bị ảnh hưởng là kết quả cần kiểm tra trong code: 0 dòng thường là 404 hoặc 409.",
      "`INSERT ... ON CONFLICT (cột unique) DO UPDATE SET x = EXCLUDED.x` là upsert nguyên tử."
    ],
    pitfalls: [
      "Chạy `DELETE FROM orders` và quên bôi đen dòng `WHERE` trong công cụ GUI: mất cả bảng. Dấu hiệu là con số trả về (`DELETE 200000`) lớn hơn nhiều so với bạn nghĩ. Có `BEGIN` ở trước thì còn `ROLLBACK` được.",
      "Không kiểm tra `rowCount` sau `UPDATE`: API trả 200 “đã cập nhật” cho một id không tồn tại.",
      "`ON CONFLICT DO NOTHING RETURNING id` rồi đọc `rows[0].id`: dòng đã tồn tại thì `rows` rỗng và code lỗi `Cannot read properties of undefined`. Phải `SELECT` lại, hoặc dùng `DO UPDATE`.",
      "Một câu `ON CONFLICT DO UPDATE` có hai dòng trùng khoá trong chính dữ liệu đưa vào: PostgreSQL báo `cannot affect row a second time` (21000). Lọc trùng trước khi chèn."
    ],
    quiz: [
      {
        q: "API tạo đơn cần trả về mã đơn vừa tạo. Cách nào đúng khi có nhiều người đặt cùng lúc?",
        options: [
          "`INSERT` xong chạy `SELECT max(id) FROM orders`",
          "`INSERT INTO orders (...) VALUES (...) RETURNING id`",
          "Đếm số dòng của bảng rồi cộng thêm một",
          "Đọc `id` lớn nhất trước, tự cộng một rồi `INSERT`"
        ],
        answer: 1,
        explain: "RETURNING lấy đúng dòng của câu lệnh đó. `max(id)` có thể là đơn của người khác vừa chèn xen vào, còn tự tính id trước thì hai request sẽ tính ra cùng một số."
      },
      {
        q: "`UPDATE orders SET status = 'cancelled' WHERE id = 5 AND status = 'pending'` chạy không lỗi và báo `UPDATE 0`. API nên hiểu thế nào?",
        options: [
          "Huỷ thành công, vì PostgreSQL không báo lỗi gì",
          "Database quá tải, cần chạy lại y nguyên câu lệnh",
          "Không có đơn 5 đang chờ: báo 404 hoặc 409 cho client",
          "Cột `status` thiếu index nên câu lệnh không tìm ra dòng"
        ],
        answer: 2,
        explain: "Không lỗi chỉ có nghĩa câu lệnh hợp lệ. 0 dòng nghĩa là đơn không tồn tại hoặc đã sang trạng thái khác. Chạy lại vẫn 0 dòng, và index chỉ ảnh hưởng tốc độ chứ không làm mất kết quả."
      },
      {
        q: "Job nhập khách hàng mỗi đêm chạy hai lần thì lỗi `23505` ở lần hai. Sửa thế nào cho chạy bao nhiêu lần cũng được và vẫn cập nhật tên mới?",
        options: [
          "Xoá hết bảng `customers` trước mỗi lần nhập dữ liệu",
          "Bỏ ràng buộc UNIQUE trên email để không còn lỗi",
          "Bắt lỗi `23505` rồi bỏ qua, chuyển sang dòng tiếp theo",
          "Dùng `ON CONFLICT (email) DO UPDATE` để sửa tên khách cũ"
        ],
        answer: 3,
        explain: "Upsert xử lý được cả khách mới lẫn khách cũ. Xoá bảng bị khoá ngoại của `orders` chặn. Bỏ UNIQUE sinh khách trùng. Bắt lỗi rồi bỏ qua thì tên mới không bao giờ được cập nhật."
      }
    ]
  },

  "p04.m1.t0": {
    videos: [
      { id: "XkqciOtQUCI", title: "Series #Database & #SQL - Tập 3: Entity Relationship Diagram #ERD", channel: "Hai Lúa học Business Analysis", lang: "vi", minutes: 11, embed: true }
    ],
    sections: [
      {
        h: "ERD: vẽ trước khi tạo bảng",
        p: [
          "ERD (Entity Relationship Diagram) mô tả các thực thể (User, Order, Product), thuộc tính của chúng và quan hệ giữa chúng. Vẽ ERD trước khi code giúp cả đội thống nhất nghiệp vụ: một đơn có nhiều sản phẩm không? Một sản phẩm thuộc nhiều danh mục không?",
          "Công cụ như dbdiagram.io, draw.io hoặc Mermaid `erDiagram` đều đủ dùng. Ghi rõ bản số (cardinality) ở mỗi đầu quan hệ và cột nào là khoá ngoại. Đọc sơ đồ dưới: một khách có 0 hoặc nhiều đơn (`||--o{`), một đơn có ít nhất một dòng hàng (`||--|{`)."
        ],
        code: {
          lang: "text",
          file: "shop.mmd",
          src: `erDiagram
  customers ||--o{ orders      : "đặt"
  orders    ||--|{ order_items : "gồm"
  products  ||--o{ order_items : "được bán trong"
  customers { bigint id PK
              text email UK }
  orders    { bigint id PK
              bigint customer_id FK
              text status
              numeric total }`
        }
      },
      {
        h: "Ba kiểu quan hệ và cách hiện thực",
        p: [
          "Mẹo: nếu bảng trung gian bắt đầu có nhiều thuộc tính và nghiệp vụ riêng, hãy coi nó là một thực thể thật (ví dụ `enrollments` giữa students và courses)."
        ],
        list: [
          "1-1: một user có đúng một profile. Hiện thực bằng FK kèm UNIQUE ở bảng phụ, hoặc dùng chung khoá chính. Thường tách bảng khi phần phụ ít dùng hoặc nhạy cảm.",
          "1-n: một customer có nhiều order. FK đặt ở phía \"nhiều\" (`orders.customer_id`).",
          "n-n: một sản phẩm có nhiều tag, một tag gắn nhiều sản phẩm. Cần bảng trung gian `product_tags(product_id, tag_id)` với khoá chính ghép. Bảng trung gian có thể mang thêm dữ liệu: `order_items` chính là bảng trung gian giữa `orders` và `products`, có thêm `qty` và `price`."
        ],
        code: {
          lang: "sql",
          file: "relations.sql",
          src: `-- 1-1: mỗi khách nhiều nhất một hồ sơ
CREATE TABLE customer_profiles (
  customer_id bigint PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
  avatar_url  text,
  birthday    date
);

-- n-n qua bảng trung gian
CREATE TABLE tags (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);
CREATE TABLE product_tags (
  product_id bigint NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  tag_id     bigint NOT NULL REFERENCES tags(id)     ON DELETE CASCADE,
  PRIMARY KEY (product_id, tag_id)
);
-- PK (product_id, tag_id) phục vụ câu hỏi "sản phẩm này có tag gì"; thêm index cho chiều ngược lại
CREATE INDEX product_tags_tag_id_idx ON product_tags (tag_id);`
        }
      },
      {
        h: "Soft delete và audit columns",
        p: [
          "Soft delete nghĩa là không xoá dòng mà đánh dấu `deleted_at`. Lợi ích: khôi phục được, giữ lịch sử cho báo cáo. Cái giá: mọi truy vấn phải nhớ lọc `deleted_at IS NULL`, và UNIQUE phải chuyển thành partial unique index để email của user đã xoá không chặn người đăng ký mới.",
          "Audit columns (`created_at`, `updated_at`, `created_by`, `updated_by`) nên có ở hầu hết bảng nghiệp vụ: khi có người hỏi “ai đổi giá sản phẩm này đêm qua”, đó là chỗ nhìn đầu tiên. Cần lịch sử đầy đủ (ai đổi gì, lúc nào) thì dùng bảng audit log riêng."
        ],
        code: {
          lang: "sql",
          file: "soft_delete.sql",
          src: `ALTER TABLE customers ADD COLUMN deleted_at timestamptz;

-- Email chỉ cần duy nhất trong các khách chưa bị xoá.
-- Tạo index mới TRƯỚC, bỏ constraint cũ SAU: làm ngược lại thì giữa hai lệnh
-- không có gì chặn email trùng, và chỉ một dòng trùng chen vào là không tạo được index nữa.
CREATE UNIQUE INDEX customers_email_active_key ON customers (email) WHERE deleted_at IS NULL;
ALTER TABLE customers DROP CONSTRAINT customers_email_key;

-- Xoá mềm rồi đăng ký lại cùng email: chạy được
UPDATE customers SET deleted_at = now() WHERE id = 5;
INSERT INTO customers (full_name, email) VALUES ('Vũ Thu Hà', 'ha@example.com');
-- Email của khách đang hoạt động thì vẫn bị chặn
INSERT INTO customers (full_name, email) VALUES ('Người khác', 'an@example.com');
-- LỖI 23505`
        }
      }
    ],
    summary: [
      "Vẽ ERD để chốt nghiệp vụ và bản số quan hệ trước khi tạo bảng.",
      "1-n: FK ở phía nhiều; n-n: bảng trung gian với khoá chính ghép; 1-1: FK + UNIQUE hoặc chung PK.",
      "Soft delete cần lọc `deleted_at IS NULL` ở mọi truy vấn và dùng partial unique index.",
      "Audit columns rẻ nhưng rất giá trị khi điều tra sự cố."
    ],
    pitfalls: [
      "Lưu quan hệ n-n bằng chuỗi `\"1,5,9\"` trong một cột: không có FK, không JOIN được hiệu quả. Hãy dùng bảng trung gian.",
      "Bật soft delete nhưng quên lọc ở một vài truy vấn, dữ liệu \"đã xoá\" hiện lại cho người dùng. Cân nhắc view hoặc scope mặc định trong ORM.",
      "Giữ UNIQUE thường trên email khi dùng soft delete, người dùng đã xoá tài khoản không thể đăng ký lại."
    ],
    quiz: [
      {
        q: "Một học viên học nhiều khoá, một khoá có nhiều học viên, và cần lưu ngày đăng ký của từng lượt học. Thiết kế nào đúng?",
        options: [
          "Thêm cột `course_id` và `enrolled_at` vào bảng `students`",
          "Thêm cột `student_ids` kiểu mảng vào bảng `courses`",
          "Bảng `enrollments(student_id, course_id, enrolled_at)`",
          "Bảng `student_courses` với một dòng cho mỗi học viên"
        ],
        answer: 2,
        explain: "Quan hệ n-n cần bảng trung gian, mỗi dòng là một lượt đăng ký nên có chỗ đặt `enrolled_at`. Cột `course_id` ở students chỉ cho mỗi người một khoá. Mảng id không có khoá ngoại nên trỏ tới học viên đã xoá mà không ai biết."
      },
      {
        q: "Khách xoá mềm tài khoản rồi đăng ký lại bằng email cũ thì nhận lỗi “email đã tồn tại”. Sửa thế nào?",
        options: [
          "Đổi UNIQUE thành unique index có `WHERE deleted_at IS NULL`",
          "Bỏ UNIQUE và chỉ kiểm tra email trùng ở code ứng dụng",
          "Thêm chữ `_deleted` vào email của dòng mới đăng ký",
          "Xoá hẳn mọi dòng cũ trùng email trước khi `INSERT`"
        ],
        answer: 0,
        explain: "Dòng xoá mềm vẫn nằm trong bảng nên UNIQUE thường vẫn tính nó. Index có điều kiện chỉ áp cho khách đang hoạt động. Kiểm tra ở code thì hai request đồng thời lọt qua. Xoá hẳn dòng cũ thì mất lịch sử, và bị khoá ngoại của đơn hàng chặn."
      },
      {
        q: "Màn hình chi tiết khách cần “mọi đơn của khách này”. Khoá ngoại của quan hệ khách và đơn đặt ở đâu?",
        options: ["`customers.order_id`", "`orders.customer_id`", "Đặt ở cả hai bảng", "Bảng `customer_orders`"],
        answer: 1,
        explain: "FK nằm ở phía “nhiều”: mỗi đơn trỏ về một khách. Đặt ở customers thì mỗi khách chỉ có một đơn. Đặt cả hai bên thì có hai nguồn sự thật có thể mâu thuẫn. Bảng trung gian chỉ cần cho quan hệ n-n."
      }
    ]
  },

  "p04.m1.t1": {
    videos: [
      { id: "TKYd6gKF2Cc", title: "CSDL PTIT | 3 DẠNG CHUẨN HÓA 1NF, 2NF, 3NF", channel: "Cô gái IT", lang: "vi", minutes: 8, embed: true },
      { id: "GFQaEYEc8_8", title: "Learn Database Normalization - 1NF, 2NF, 3NF, 4NF, 5NF", channel: "Decomplexify", lang: "en", minutes: 29, embed: true }
    ],
    sections: [
      {
        h: "Chuẩn hoá để làm gì?",
        p: [
          "Chuẩn hoá (normalization) là tổ chức bảng sao cho mỗi sự thật chỉ lưu ở một chỗ. Khi tên khách hàng được chép vào từng dòng đơn hàng, đổi tên phải sửa hàng nghìn dòng và rất dễ sót. Đó là update anomaly.",
          "Ba loại bất thường mà chuẩn hoá loại bỏ: update anomaly (sửa một chỗ quên chỗ khác), insert anomaly (không thêm được sản phẩm vì chưa có đơn nào), delete anomaly (xoá đơn cuối cùng làm mất luôn thông tin sản phẩm)."
        ]
      },
      {
        h: "1NF, 2NF, 3NF, BCNF bằng ví dụ",
        p: [
          "Với hầu hết hệ thống OLTP (giao dịch), đạt 3NF là mục tiêu mặc định hợp lý."
        ],
        list: [
          "1NF: mỗi ô chứa một giá trị nguyên tố, không có nhóm lặp. Cột `phones = '090..., 091...'` vi phạm 1NF; tách ra bảng `user_phones`.",
          "2NF: đạt 1NF và mọi cột không khoá phụ thuộc vào toàn bộ khoá chính, không chỉ một phần. Trong `order_items(order_id, product_id, qty, product_name)`, `product_name` chỉ phụ thuộc `product_id` nên phải để ở bảng `products`.",
          "3NF: đạt 2NF và không có phụ thuộc bắc cầu. Trong `employees(id, department_id, department_name)`, `department_name` phụ thuộc `department_id` chứ không phải `id`, nên tách bảng `departments`.",
          "BCNF: mọi phụ thuộc hàm X → Y đều có X là siêu khoá. Chặt hơn 3NF một chút; thực tế hiếm khi khác biệt."
        ]
      },
      {
        h: "Phi chuẩn hoá có chủ đích",
        p: [
          "Chuẩn hoá tối đa có thể làm màn hình danh sách phải JOIN 6 bảng. Phi chuẩn hoá (denormalization) là cố ý lưu trùng dữ liệu để đọc nhanh hơn, và bạn chấp nhận trách nhiệm đồng bộ nó.",
          "Có một trường hợp trông như lưu trùng nhưng bắt buộc: `order_items.price` giữ giá tại thời điểm mua, vì `products.price` sẽ đổi. Đó là hai sự thật khác nhau, không phải dữ liệu trùng.",
          "Các dạng phi chuẩn hoá phổ biến: cột đếm `customers.order_count`, cột tổng `orders.total`, materialized view cho báo cáo, bản đọc trong Elasticsearch. Đo trước, phi chuẩn hoá sau, và luôn có câu lệnh tính lại từ nguồn chuẩn."
        ],
        code: {
          lang: "sql",
          file: "denormalize.sql",
          src: `ALTER TABLE customers ADD COLUMN order_count int NOT NULL DEFAULT 0;

-- Cập nhật bộ đếm trong cùng transaction với việc thêm đơn
BEGIN;
INSERT INTO orders (customer_id, total) VALUES (2, 490000);
UPDATE customers SET order_count = order_count + 1 WHERE id = 2;
COMMIT;

-- Job đối soát: tính lại từ nguồn chuẩn, chỉ ghi những dòng bị lệch.
-- LEFT JOIN từ customers để khách KHÔNG còn đơn nào cũng có mặt và về được 0
UPDATE customers c
SET order_count = s.n
FROM (
  SELECT c2.id, COUNT(o.id) AS n
  FROM customers c2 LEFT JOIN orders o ON o.customer_id = c2.id
  GROUP BY c2.id
) s
WHERE s.id = c.id AND c.order_count <> s.n
RETURNING c.id, c.order_count;`
        }
      }
    ],
    summary: [
      "Chuẩn hoá giúp mỗi sự thật lưu một chỗ, loại bỏ update/insert/delete anomaly.",
      "3NF là mặc định tốt cho hệ thống giao dịch.",
      "Phi chuẩn hoá là đánh đổi: đọc nhanh hơn, đổi lại phải đồng bộ dữ liệu trùng.",
      "Giá tại thời điểm mua là dữ liệu lịch sử cần lưu lại, không phải trùng lặp thừa."
    ],
    pitfalls: [
      "In lại hoá đơn cũ bằng `products.price` hiện tại: tổng tiền trên hoá đơn không khớp số khách đã trả. Lưu giá lúc mua vào `order_items.price`.",
      "Phi chuẩn hoá khi chưa đo, sinh ra bug đồng bộ mà không tăng tốc bao nhiêu. Hãy dùng EXPLAIN ANALYZE và index trước.",
      "Cập nhật cột đếm ngoài transaction với thao tác chính, số liệu lệch dần. Hãy làm trong cùng transaction và có job đối soát.",
      "Job đối soát viết `FROM (SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id)`: khách không còn đơn nào không có mặt trong subquery, nên bộ đếm của họ đứng mãi ở số cũ. Phải đi từ bảng cha bằng `LEFT JOIN`."
    ],
    quiz: [
      {
        q: "Bảng `employees(id, department_id, department_name)`: phòng “Kho” đổi tên thành “Kho vận”, phải sửa 40 dòng và sót 2 dòng. Bảng vi phạm dạng chuẩn nào?",
        options: [
          "1NF, vì có hai cột nói về phòng ban",
          "2NF, vì phụ thuộc một phần khoá chính",
          "3NF, vì tên phòng phụ thuộc mã phòng",
          "Không vi phạm, chỉ là quên sửa hai dòng"
        ],
        answer: 2,
        explain: "`department_name` phụ thuộc `department_id` chứ không trực tiếp vào `id`: phụ thuộc bắc cầu, vi phạm 3NF. Khoá chính chỉ có một cột nên không thể vi phạm 2NF. Tách bảng `departments` thì đổi tên chỉ sửa một dòng."
      },
      {
        q: "Đồng nghiệp muốn bỏ cột `order_items.price` vì “đã có `products.price`, lưu hai nơi là trùng”. Trả lời thế nào?",
        options: [
          "Đúng, bỏ đi rồi JOIN sang products khi cần",
          "Đúng, nhưng giữ lại một index để JOIN nhanh",
          "Sai, vì JOIN với products chậm hơn đọc thẳng cột",
          "Sai, vì đơn cũ phải giữ đúng giá lúc khách mua"
        ],
        answer: 3,
        explain: "Giá lúc mua và giá hiện tại là hai sự thật khác nhau. Bỏ cột đi thì ngày mai đổi giá, mọi hoá đơn cũ đổi theo. Bớt được một JOIN chỉ là tác dụng phụ, không phải lý do."
      },
      {
        q: "Shop chỉ lưu tên và giá sản phẩm ngay trong bảng dòng đơn hàng. Huỷ và xoá đơn duy nhất có “Loa JBL Go 4” thì mất gì?",
        options: [
          "Mất luôn thông tin sản phẩm, vì nó chỉ nằm ở dòng vừa xoá",
          "Không mất gì, vì sản phẩm được tạo lại ở đơn hàng kế tiếp",
          "Mất khoá ngoại, nên các đơn hàng khác cũng không đọc được",
          "Mất index của bảng, nên phải chạy REINDEX sau khi xoá"
        ],
        answer: 0,
        explain: "Đây là delete anomaly: xoá một sự thật (đơn hàng) kéo mất một sự thật khác (sản phẩm). Tách bảng `products` thì xoá đơn không đụng tới danh mục hàng."
      }
    ]
  },

  "p04.m1.t2": {
    videos: [
      { id: "CcfEjMISKoQ", title: "12 phút hiểu tất cả về INDEX trong Database", channel: "sydexa", lang: "vi", minutes: 13, embed: true },
      { id: "-qNSXK7s7_w", title: "Database Indexing Explained (with PostgreSQL)", channel: "Hussein Nasser", lang: "en", minutes: 18, embed: true }
    ],
    sections: [
      {
        h: "Index hoạt động thế nào?",
        p: [
          "Không có index, Postgres phải đọc từng dòng của bảng (Seq Scan) để tìm dữ liệu. Index giống mục lục sách: một cấu trúc riêng lưu giá trị cột đã sắp xếp kèm vị trí dòng, giúp tìm nhanh mà không đọc hết bảng.",
          "Loại mặc định là B-tree: cây cân bằng hỗ trợ `=`, `<`, `>`, `BETWEEN`, `ORDER BY` và `LIKE 'abc%'` (tiền tố, với collation phù hợp hoặc operator class `text_pattern_ops`). Độ phức tạp tìm kiếm là O(log n), nên bảng 100 triệu dòng vẫn chỉ cần vài lần đọc trang.",
          "Cái giá: `INSERT` phải ghi vào mọi index của bảng, `UPDATE` cột có index cũng vậy. Đo thử trên bảng 6 index: chèn 1.000 dòng sinh 8.000 bản ghi WAL thay vì 2.000. `UPDATE` cột không có index thường rẻ hơn (HOT update, không đụng index), còn `DELETE` chỉ đánh dấu dòng và để `VACUUM` dọn index sau. Mỗi index phải có một truy vấn thật cần tới nó."
        ]
      },
      {
        h: "Composite, partial và covering index",
        p: [
          "Ví dụ: màn hình “đơn hàng của tôi” lọc theo `customer_id` và sắp xếp `created_at DESC`. Index `(customer_id, created_at DESC)` phục vụ cả lọc lẫn sắp xếp, không cần bước sort riêng. Hình dung danh bạ sắp theo họ rồi mới tới tên: tìm theo họ thì nhanh, chỉ biết tên thì phải lật cả cuốn."
        ],
        list: [
          "Composite `(a, b)`: dùng tốt cho điều kiện trên `a`, hoặc `a` và `b`, nhưng thường kém hiệu quả khi chỉ lọc `b` (PostgreSQL 18 có thêm skip scan giúp trường hợp này khi cột `a` có ít giá trị khác nhau, nhưng đừng dựa vào nó). Quy tắc: cột lọc bằng `=` đặt trước, cột lọc khoảng hoặc sắp xếp đặt sau.",
          "Partial: chỉ index một phần dòng thỏa `WHERE`. Ví dụ chỉ index đơn `pending` vì truy vấn chỉ quan tâm đến chúng; index nhỏ và nhanh hơn nhiều.",
          "Covering với `INCLUDE`: thêm cột vào lá của index để truy vấn lấy được dữ liệu ngay từ index (Index Only Scan) mà không phải đọc bảng.",
          "Expression index: index trên biểu thức, như `lower(email)`, để truy vấn `WHERE lower(email) = ...` dùng được index."
        ],
        code: {
          lang: "sql",
          file: "indexes.sql",
          src: `-- Lọc theo khách, sắp xếp mới nhất
CREATE INDEX orders_customer_created_idx ON orders (customer_id, created_at DESC);

-- Chỉ index đơn đang chờ xử lý
CREATE INDEX orders_pending_idx ON orders (created_at) WHERE status = 'pending';

-- Covering: lấy status, total ngay từ index
CREATE INDEX orders_customer_cover_idx ON orders (customer_id) INCLUDE (status, total);

-- Tìm email không phân biệt hoa thường
CREATE UNIQUE INDEX customers_email_lower_idx ON customers (lower(email));

-- Bảng lớn đang chạy production: tạo mà không chặn ghi
CREATE INDEX CONCURRENTLY orders_created_idx ON orders (created_at);

-- Lệnh CONCURRENTLY hỏng giữa chừng để lại index INVALID. Luôn kiểm tra:
SELECT indexrelid::regclass AS index_hong FROM pg_index WHERE NOT indisvalid;
-- Có dòng nào thì: DROP INDEX CONCURRENTLY <tên>; rồi tạo lại`
        }
      },
      {
        h: "GIN cho jsonb, mảng và full-text",
        p: [
          "B-tree lưu một giá trị cho mỗi dòng. Nhưng một cột `jsonb`, mảng `tags` hay `tsvector` chứa nhiều phần tử. GIN (Generalized Inverted Index) là index đảo ngược: với mỗi phần tử (key, tag, từ) nó lưu danh sách dòng chứa phần tử đó.",
          "GIN tăng tốc toán tử `@>`, `?` trên jsonb, `&&`/`@>` trên mảng và `@@` cho full-text. Đổi lại, GIN tốn công cập nhật hơn B-tree. Postgres còn có GiST (dữ liệu hình học, khoảng), BRIN (bảng rất lớn có dữ liệu tăng dần theo thời gian) và Hash."
        ],
        code: {
          lang: "sql",
          file: "gin.sql",
          src: `ALTER TABLE products
  ADD COLUMN tags       text[] NOT NULL DEFAULT '{}',
  ADD COLUMN attributes jsonb  NOT NULL DEFAULT '{}';

CREATE INDEX products_tags_gin ON products USING gin (tags);
SELECT id, name FROM products WHERE tags @> ARRAY['bluetooth'];

-- jsonb_path_ops: nhỏ hơn, chỉ hỗ trợ @> và các toán tử jsonpath
CREATE INDEX products_attr_path_gin ON products USING gin (attributes jsonb_path_ops);
SELECT id, name FROM products WHERE attributes @> '{"color": "black"}';`
        }
      }
    ],
    summary: [
      "Index đổi tốc độ đọc lấy chi phí ghi và dung lượng; chỉ tạo cho truy vấn thật sự cần.",
      "B-tree là mặc định; composite index phụ thuộc thứ tự cột (bằng trước, khoảng/sắp xếp sau).",
      "Partial index nhỏ gọn cho tập con dữ liệu; INCLUDE cho phép Index Only Scan.",
      "GIN dành cho jsonb, mảng và full-text; dùng `CREATE INDEX CONCURRENTLY` trên production."
    ],
    pitfalls: [
      "Viết `WHERE lower(email) = $1` nhưng chỉ có index trên `email`: planner không dùng được, đăng nhập chậm dần theo số khách. Tạo expression index, hoặc đổi về chữ thường ngay khi lưu. Lỗi cùng họ: `created_at::date = ...`, `customer_id::text = ...`.",
      "Tạo index `(created_at, customer_id)` cho truy vấn lọc `customer_id = ?`: EXPLAIN vẫn ghi “Index Scan” nên tưởng đã xong, nhưng số trang đọc vẫn gấp nhiều lần. Đặt cột lọc bằng lên trước.",
      "Chạy `CREATE INDEX` thường trên bảng lớn ở production, chặn mọi lệnh ghi trong nhiều phút. Dùng `CONCURRENTLY` (không chạy được trong transaction block).",
      "`CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS` thất bại vì có dữ liệu trùng, chạy lại thì báo thành công. Thật ra nó thấy tên index đã tồn tại nên bỏ qua, còn index đó đang INVALID và không chặn gì cả. Kiểm tra `pg_index.indisvalid`."
    ],
    quiz: [
      {
        q: "Bảng `orders` có index `(customer_id, created_at)`, 200.000 dòng của 2.000 khách. Truy vấn nào hầu như không nhờ được index này?",
        options: [
          "WHERE customer_id = 5",
          "WHERE created_at > '2026-01-01'",
          "WHERE customer_id = 5 AND created_at > '2026-01-01'",
          "WHERE customer_id = 5 ORDER BY created_at DESC"
        ],
        answer: 1,
        explain: "Index sắp theo khách trước, nên chỉ biết thời gian thì các dòng cần tìm nằm rải ở mọi khách. Skip scan từ PostgreSQL 18 chỉ giúp khi cột đầu có rất ít giá trị khác nhau, không phải 2.000. Dòng cuối vẫn dùng được: B-tree đọc ngược bình thường."
      },
      {
        q: "Cột `attributes` (jsonb) đã có GIN index nhưng `WHERE attributes->>'color' = 'black'` vẫn Seq Scan. Sửa ít nhất thế nào?",
        options: [
          "Đổi GIN thành B-tree trên cả cột `attributes`",
          "Chạy `REINDEX` vì index đã cũ so với dữ liệu",
          "Viết lại thành `attributes @> '{\"color\": \"black\"}'`",
          "Tách `color` ra bảng riêng rồi JOIN khi cần lọc"
        ],
        answer: 2,
        explain: "GIN trên jsonb hỗ trợ `@>` và `?`, không hỗ trợ `->>`. Viết lại điều kiện là đủ, hoặc tạo expression index trên `(attributes->>'color')`. B-tree trên cả cột jsonb chỉ so sánh nguyên cả giá trị."
      },
      {
        q: "Trang danh sách chỉ cần `status` và `total` của đơn theo khách. Thêm `INCLUDE (status, total)` vào index theo `customer_id` để làm gì?",
        options: [
          "Để lọc nhanh theo `status` mà không cần `customer_id`",
          "Để index tự cập nhật khi `total` của đơn thay đổi",
          "Để kết quả được sắp xếp sẵn theo `total` tăng dần",
          "Để lấy đủ cột ngay trong index, khỏi đọc sang bảng"
        ],
        answer: 3,
        explain: "Cột INCLUDE nằm ở lá của index, không tham gia tìm kiếm hay sắp xếp. Nhờ nó truy vấn chạy Index Only Scan. Điều kiện là trang dữ liệu đã được VACUUM đánh dấu “mọi người đều thấy”, nếu không vẫn phải ghé bảng (dòng `Heap Fetches` trong EXPLAIN)."
      }
    ]
  },

  "p04.m1.t3": {
    videos: [
      { id: "P7EUFtjeAmI", title: "Postgres Explain Explained - How Databases Prepare Optimal Query Plans to Execute SQL", channel: "Hussein Nasser", lang: "en", minutes: 10, embed: true }
    ],
    sections: [
      {
        h: "Planner quyết định cách chạy truy vấn",
        p: [
          "SQL chỉ nói bạn muốn gì, không nói làm thế nào. Query planner của Postgres xem xét nhiều kế hoạch (dùng index nào, JOIN theo thứ tự nào, Nested Loop hay Hash Join) và chọn kế hoạch có cost ước tính thấp nhất. Ước tính dựa vào thống kê về dữ liệu: số dòng, phân bố giá trị, tỉ lệ NULL.",
          "`EXPLAIN` in kế hoạch dự kiến mà không chạy. `EXPLAIN ANALYZE` chạy thật truy vấn và in thêm thời gian, số dòng thực tế. `BUFFERS` cho thấy số trang (block 8 KB) đọc từ bộ nhớ đệm (`shared hit`) hay phải đọc từ đĩa/OS (`read`); từ PostgreSQL 18, `EXPLAIN ANALYZE` tự kèm BUFFERS, ở bản cũ hơn phải ghi rõ `EXPLAIN (ANALYZE, BUFFERS)`. Lưu ý: `EXPLAIN ANALYZE` một lệnh `UPDATE`/`DELETE` sẽ thực sự thay đổi dữ liệu, hãy bọc trong `BEGIN ... ROLLBACK`.",
          "Muốn thấy khác biệt phải có dữ liệu đủ lớn. File dưới sinh 200.000 đơn bằng `generate_series(1, 200000)`: hàm này trả về dãy số, mỗi số thành một dòng. Dữ liệu tính từ `g` nên ai chạy cũng ra giống nhau."
        ],
        code: {
          lang: "sql",
          file: "shop_big.sql",
          src: `-- Chạy sau shop.sql: 20.000 khách, 1.000 sản phẩm, 200.000 đơn, 400.000 dòng hàng
TRUNCATE order_items, orders, products, customers RESTART IDENTITY;

INSERT INTO customers (full_name, email)
SELECT 'Khách ' || g, 'khach' || g || '@example.com' FROM generate_series(1, 20000) g;

INSERT INTO products (name, price, stock)
SELECT 'Sản phẩm ' || g, 10000 * (1 + g % 200), g % 50 FROM generate_series(1, 1000) g;

-- 2.000 khách hay mua, mỗi khách 100 đơn; 4 phút có một đơn, từ đầu năm 2025
INSERT INTO orders (customer_id, status, total, created_at)
SELECT 1 + (g * 7919) % 2000,
       CASE WHEN g % 100 = 0 THEN 'pending' WHEN g % 20 = 1 THEN 'cancelled' ELSE 'paid' END,
       10000 * (1 + g % 300),
       timestamptz '2025-01-01 00:00+07' + g * interval '4 minutes'
FROM generate_series(1, 200000) g;

INSERT INTO order_items (order_id, product_id, qty, price)
SELECT o, 1 + (o * 31 + k * 499) % 1000, 1 + o % 3, 10000 * (1 + o % 200)
FROM generate_series(1, 200000) o, generate_series(0, 1) k;

VACUUM ANALYZE;`
        }
      },
      {
        h: "Đọc một kế hoạch chậm",
        p: [
          "Truy vấn “20 đơn mới nhất của khách 42” trên 200.000 đơn, chưa có index. Kế hoạch dưới chụp thật bằng `EXPLAIN (ANALYZE, BUFFERS)`. Đọc từ nút thụt sâu nhất ra ngoài, và nhìn ba chỗ theo thứ tự này:",
          "Mỗi nút có `cost=khởi_động..tổng rows=ước_tính` và, với ANALYZE, `actual time=... rows=thực_tế loops=...`. Cost là đơn vị tương đối của planner, không phải mili giây. Khi `loops` lớn hơn 1, `time` và `rows` là trung bình cho MỖI vòng; nhân với `loops` để ra tổng."
        ],
        list: [
          "`Rows Removed by Filter: 199900`: đọc 200.000 dòng, vứt đi 199.900 để giữ 100. Đây là dấu hiệu rõ nhất của thiếu index.",
          "`Buffers: shared hit=1667`: đọc 1.667 trang 8 KB (13 MB) cho 20 dòng kết quả. Dùng số này để so trước và sau, vì thời gian nhảy lung tung theo tải của máy còn số trang thì không.",
          "`Sort`: gom đủ 100 dòng rồi mới sắp xếp. Có index đúng thứ tự thì bước này biến mất."
        ],
        code: {
          lang: "text",
          file: "truoc.txt",
          src: `EXPLAIN (ANALYZE, BUFFERS)
SELECT id, total FROM orders WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;

Limit  (cost=4169.66..4169.71 rows=20 width=21) (actual time=34.687..34.693 rows=20.00 loops=1)
  Buffers: shared hit=1667
  ->  Sort  (cost=4169.66..4169.91 rows=100 width=21) (actual time=34.681..34.684 rows=20.00 loops=1)
        Sort Key: created_at DESC
        Sort Method: top-N heapsort  Memory: 27kB
        Buffers: shared hit=1667
        ->  Seq Scan on orders  (cost=0.00..4167.00 rows=100 width=21) (actual time=0.239..34.448 rows=100.00 loops=1)
              Filter: (customer_id = 42)
              Rows Removed by Filter: 199900
              Buffers: shared hit=1667
Planning Time: 2.012 ms
Execution Time: 34.756 ms`
        }
      },
      {
        h: "Sửa và chứng minh bằng số",
        p: [
          "Thêm `CREATE INDEX orders_customer_created_idx ON orders (customer_id, created_at DESC);` rồi đo lại đúng câu đó. 1.667 trang còn 23 trang, giảm 72 lần, không còn Sort và không còn dòng bị lọc bỏ.",
          "Thử index ngược `(created_at, customer_id)`: kế hoạch cũng ghi “Index Scan” nhưng phải đọc 173 trang, gấp 7 lần, vì đi qua đơn của mọi khách khác. Vì vậy đừng dừng ở chữ “Index Scan”, hãy nhìn `Buffers`.",
          "Từ PostgreSQL 18, `rows` thực tế in dạng thập phân (`rows=20.00`), nút index có dòng `Index Searches`, và `EXPLAIN ANALYZE` tự kèm BUFFERS. Bản cũ hơn phải ghi rõ `BUFFERS`."
        ],
        list: [
          "`Seq Scan`: đọc cả bảng. Bình thường với bảng nhỏ hoặc khi lấy phần lớn dòng; đáng lo khi bảng lớn mà chỉ lấy vài dòng.",
          "`Index Scan`: đi theo index rồi đọc dòng trong bảng. `Index Only Scan`: lấy hết dữ liệu từ index.",
          "`Bitmap Heap Scan`: gom vị trí từ index rồi đọc bảng theo thứ tự trang, hợp với số dòng trung bình.",
          "`Nested Loop`, `Hash Join`, `Merge Join`: ba chiến lược JOIN. Nested Loop với `loops` hàng chục nghìn thường là chỗ tốn thời gian.",
          "`Sort Method: external merge  Disk`: sắp xếp tràn ra đĩa, thường do thiếu index hoặc `work_mem` nhỏ."
        ],
        code: {
          lang: "text",
          file: "sau.txt",
          src: `Limit  (cost=0.42..79.96 rows=20 width=21) (actual time=0.014..0.032 rows=20.00 loops=1)
  Buffers: shared hit=23
  ->  Index Scan using orders_customer_created_idx on orders  (cost=0.42..398.13 rows=100 width=21) (actual time=0.013..0.030 rows=20.00 loops=1)
        Index Cond: (customer_id = 42)
        Index Searches: 1
        Buffers: shared hit=23
Planning Time: 0.079 ms
Execution Time: 0.047 ms`
        }
      },
      {
        h: "Ước lượng sai và ANALYZE",
        p: [
          "Dấu hiệu quan trọng nhất là `rows` ước tính lệch xa `rows` thực tế (ví dụ ước 10, thực tế 500.000). Planner tin rằng chỉ có 10 dòng nên chọn Nested Loop, và truy vấn chậm hàng trăm lần.",
          "Nguyên nhân phổ biến là thống kê cũ, ví dụ ngay sau khi import hàng loạt dữ liệu. Autovacuum định kỳ chạy ANALYZE, nhưng sau các thay đổi lớn bạn nên chạy `ANALYZE ten_bang;` thủ công. Với các cột có tương quan (city và district), `CREATE STATISTICS` giúp planner ước tính tốt hơn.",
          "Quy trình tối ưu: tìm truy vấn chậm bằng `log_min_duration_statement` hoặc `pg_stat_statements` → `EXPLAIN (ANALYZE, BUFFERS)` → tìm nút đọc nhiều trang nhất và chỗ ước tính lệch → thêm index hoặc viết lại truy vấn → đo lại. `pg_stat_statements` là extension phải nạp lúc khởi động: thêm `-c shared_preload_libraries=pg_stat_statements` vào cuối lệnh `docker run ... postgres:18`, rồi `CREATE EXTENSION`. Dịch vụ managed thường nạp sẵn, chỉ cần tạo extension."
        ],
        code: {
          lang: "sql",
          file: "stats.sql",
          src: `ANALYZE orders;

-- Lệnh ghi: chạy thử rồi huỷ, vì EXPLAIN ANALYZE thực thi thật
BEGIN;
EXPLAIN (ANALYZE, BUFFERS) UPDATE orders SET status = 'cancelled' WHERE id = 1;
ROLLBACK;`
        }
      },
      {
        h: "Tìm truy vấn đáng sửa bằng pg_stat_statements",
        p: [
          "Đừng sửa truy vấn chậm nhất, hãy sửa truy vấn ngốn nhiều thời gian nhất: 5 ms gọi 200.000 lần nặng hơn 3 giây gọi 2 lần. Sắp theo `total_exec_time`."
        ],
        code: {
          lang: "sql",
          file: "top_queries.sql",
          src: `-- Không chạy trên schema shop thường: cần server nạp sẵn pg_stat_statements như mô tả ở trên
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

SELECT calls,
       round(total_exec_time) AS total_ms,
       round(mean_exec_time::numeric, 2) AS mean_ms,
       shared_blks_hit + shared_blks_read AS pages,
       left(query, 80) AS query
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;`
        }
      }
    ],
    summary: [
      "EXPLAIN in kế hoạch dự kiến; EXPLAIN ANALYZE chạy thật và in số liệu thực tế.",
      "Nhìn trước hết: `Rows Removed by Filter` lớn, `Buffers` lớn, `rows` ước tính lệch xa thực tế.",
      "So trước và sau bằng số trang (`Buffers`), không bằng mili giây.",
      "Có chữ “Index Scan” chưa chắc đã tốt: index sai thứ tự cột vẫn đọc nhiều trang.",
      "Ước tính lệch xa thực tế thường do thống kê cũ: chạy `ANALYZE`.",
      "Chọn truy vấn cần sửa theo `total_exec_time` trong `pg_stat_statements`."
    ],
    pitfalls: [
      "Chạy `EXPLAIN ANALYZE DELETE ...` trên production mà quên ROLLBACK, dữ liệu bị xoá thật.",
      "Kết luận “Seq Scan là xấu” trên bảng 500 dòng rồi thêm index: planner vẫn chọn Seq Scan, vì đọc cả bảng chỉ mất vài trang. Dấu hiệu nên lo là bảng lớn cộng `Rows Removed by Filter` lớn.",
      "Test hiệu năng trên DB dev chỉ có vài trăm dòng, kế hoạch khác hoàn toàn production. Hãy test với lượng dữ liệu gần thực tế."
    ],
    quiz: [
      {
        q: "Đồng nghiệp chạy `EXPLAIN ANALYZE DELETE FROM orders WHERE created_at < '2025-06-01'` trên production “chỉ để xem kế hoạch”. Chuyện gì xảy ra?",
        options: [
          "Các đơn trước tháng 6/2025 bị xoá thật",
          "Chỉ in kế hoạch, dữ liệu vẫn nguyên vẹn",
          "PostgreSQL cập nhật thống kê rồi in kế hoạch",
          "PostgreSQL từ chối vì chỉ nhận câu SELECT"
        ],
        answer: 0,
        explain: "ANALYZE trong EXPLAIN nghĩa là chạy thật. Muốn xem kế hoạch của lệnh ghi thì bỏ ANALYZE, hoặc bọc trong BEGIN và ROLLBACK. Nó cũng không cập nhật thống kê: đó là lệnh `ANALYZE` riêng."
      },
      {
        q: "Kế hoạch ghi `rows=5` ước tính nhưng `actual rows=800000`, ngay sau khi import một file lớn. Làm gì đầu tiên?",
        options: [
          "Tăng `max_connections` rồi chạy lại truy vấn",
          "Chạy `ANALYZE` cho bảng vừa import rồi xem lại",
          "Xoá các index của bảng để planner phải chọn lại",
          "Tăng `work_mem` cho toàn bộ server rồi đo lại"
        ],
        answer: 1,
        explain: "Planner ước tính theo thống kê, mà thống kê chưa biết có dữ liệu mới. Chạy ANALYZE mất vài giây. work_mem chỉ giúp bước Sort hoặc Hash, không sửa được ước tính sai."
      },
      {
        q: "Sau khi thêm index, kế hoạch đổi từ Seq Scan sang Index Scan nhưng `Buffers` chỉ giảm từ 1.667 xuống 1.400 cho 20 dòng kết quả. Kết luận nào hợp lý?",
        options: [
          "Đã tối ưu xong, vì kế hoạch dùng Index Scan",
          "Cache còn lạnh, chạy lại vài lần sẽ giảm tiếp",
          "Index sai thứ tự cột, vẫn đi qua nhiều dòng thừa",
          "Bảng quá nhỏ nên index không có tác dụng gì"
        ],
        answer: 2,
        explain: "1.400 trang cho 20 dòng nghĩa là index không dẫn thẳng tới chỗ cần. Thường do cột lọc bằng không đứng đầu. Cache nóng chỉ đổi `read` thành `hit`, tổng số trang không giảm."
      }
    ]
  },

  "p04.m1.t4": {
    videos: [
      { id: "h0Y9oaBQv9w", title: "Giải quyết N + 1 Problem, ngoài JOIN thì cách hệ thống LỚN như FB hay Netflix sử dụng là đây!", channel: "Tips Javascript", lang: "vi", minutes: 12, embed: true }
    ],
    sections: [
      {
        h: "N+1 là gì và vì sao nguy hiểm?",
        p: [
          "N+1 xảy ra khi bạn chạy 1 truy vấn lấy danh sách N bản ghi, rồi trong vòng lặp chạy thêm 1 truy vấn cho mỗi bản ghi để lấy dữ liệu liên quan. Tổng cộng N+1 truy vấn.",
          "Với 20 đơn hàng thì 21 truy vấn có vẻ ổn trên máy local, nơi mỗi truy vấn mất 0,2 ms. Trên production, mỗi lượt đi về tới DB mất 1–2 ms, trang có 200 dòng thành 400 ms chỉ riêng độ trễ mạng, chưa kể chiếm kết nối trong pool.",
          "ORM làm N+1 rất dễ xảy ra vì lazy loading hoặc vì bạn gọi repository trong vòng lặp mà không nhận ra.",
          "Ví dụ dưới là trang quản trị “50 đơn mới nhất kèm tên khách”. `prisma` là client đã dựng sẵn (cách dựng ở bài ORM của chương). Nguyên lý giống hệt với `pg`, TypeORM hay Drizzle."
        ],
        code: {
          lang: "typescript",
          file: "n-plus-one.ts",
          src: `// SAI: 1 truy vấn lấy đơn + 50 truy vấn lấy khách
const orders = await prisma.order.findMany({ take: 50, orderBy: { id: 'desc' } });
for (const order of orders) {
  const customer = await prisma.customer.findUnique({ where: { id: order.customerId } });
  console.log(order.id, customer?.fullName);
}`
        }
      },
      {
        h: "Nhận diện trong log",
        p: [
          "Bật log truy vấn ở môi trường dev (Prisma: `log: ['query']`, TypeORM: `logging: true`, Drizzle: `logger: true`). Dấu hiệu N+1: cùng một câu SQL chỉ khác tham số lặp lại hàng chục lần liên tiếp trong một request.",
          "Ở production, APM/tracing (OpenTelemetry) cho thấy một span HTTP chứa hàng trăm span DB nhỏ. `pg_stat_statements` cũng lộ ra truy vấn có `calls` rất cao nhưng `mean_exec_time` rất thấp."
        ],
        code: {
          lang: "text",
          file: "log truy vấn của một request",
          src: `SELECT id, customer_id, total FROM orders ORDER BY id DESC LIMIT 50   2.1 ms
SELECT id, full_name FROM customers WHERE id = $1   [1801]            0.4 ms
SELECT id, full_name FROM customers WHERE id = $1   [1882]            0.3 ms
SELECT id, full_name FROM customers WHERE id = $1   [1963]            0.4 ms
... thêm 47 dòng giống hệt, chỉ khác tham số
GET /admin/orders 200 87 ms   db_queries=51`
        }
      },
      {
        h: "Cách sửa",
        p: [
          "Lưu ý: eager loading quá tay cũng có hại. Include 5 tầng quan hệ có thể kéo về hàng MB dữ liệu không dùng. Chỉ lấy những gì màn hình cần, và dùng `select` để giới hạn cột."
        ],
        list: [
          "Eager loading/JOIN: yêu cầu ORM lấy quan hệ cùng lúc (`include` trong Prisma, `with` trong Drizzle relational query, `relations` trong TypeORM).",
          "Batch bằng `IN`: gom các ID rồi truy vấn một lần `WHERE id = ANY($1)`, sau đó ghép bằng Map trong code.",
          "DataLoader (GraphQL): gom mọi lời gọi `load(id)` trong cùng một tick thành một truy vấn batch, và cache trong phạm vi một request."
        ],
        code: {
          lang: "typescript",
          file: "fix.ts",
          src: `// Cách 1: eager loading, số truy vấn cố định dù có bao nhiêu đơn
const list = await prisma.order.findMany({
  take: 50,
  orderBy: { id: 'desc' },
  include: { customer: { select: { id: true, fullName: true } } },
});

// Cách 2: gom id, hỏi một lần, ghép bằng Map (dùng được với driver nào cũng vậy)
const { rows: orders } = await pool.query('SELECT id, customer_id, total FROM orders ORDER BY id DESC LIMIT 50');
const ids = [...new Set(orders.map((o) => o.customer_id))];
const { rows: customers } = await pool.query('SELECT id, full_name FROM customers WHERE id = ANY($1)', [ids]);
const byId = new Map(customers.map((c) => [c.id, c]));
const result = orders.map((o) => ({ ...o, customer: byId.get(o.customer_id) ?? null }));

// Cách 3: DataLoader, tạo mới cho mỗi request
import DataLoader from 'dataloader';
const customerLoader = new DataLoader(async (ids: readonly string[]) => {
  const { rows } = await pool.query('SELECT id, full_name FROM customers WHERE id = ANY($1)', [ids]);
  const map = new Map(rows.map((c) => [c.id, c]));
  return ids.map((id) => map.get(id) ?? null); // đúng thứ tự và đủ số phần tử của ids
});`
        }
      }
    ],
    summary: [
      "N+1 = 1 truy vấn danh sách + N truy vấn con trong vòng lặp; chi phí chủ yếu là round-trip.",
      "Nhận diện bằng log truy vấn ở dev và tracing/pg_stat_statements ở production.",
      "Sửa bằng eager loading, batch với IN/ANY, hoặc DataLoader cho GraphQL.",
      "Không eager load quá mức; chọn đúng cột và quan hệ màn hình cần."
    ],
    pitfalls: [
      "Dùng một DataLoader toàn cục cho mọi request: cache bị chia sẻ giữa người dùng, lộ dữ liệu và dữ liệu cũ. Tạo DataLoader mới cho mỗi request.",
      "Hàm batch của DataLoader trả mảng không đúng thứ tự hoặc thiếu phần tử so với `ids`, dữ liệu bị gán nhầm. Luôn map lại theo thứ tự đầu vào.",
      "Chỉ thử với 3 bản ghi ở local nên không thấy N+1, lên production trang chậm dần theo số đơn. Viết test đếm số truy vấn: 5 dòng và 50 dòng phải tốn cùng số truy vấn."
    ],
    quiz: [
      {
        q: "Log của một request có `SELECT ... FROM customers WHERE id = $1` lặp 100 lần, chỉ khác tham số, mỗi câu 0,3 ms. Sửa gì?",
        options: [
          "Thêm index cho `customers.id` để mỗi câu nhanh hơn nữa",
          "Tăng pool lên 100 kết nối để chạy song song cả 100 câu",
          "Cache kết quả từng khách vào Redis để đỡ gọi database",
          "Gom id lại, hỏi một lần bằng `WHERE id = ANY($1)`"
        ],
        answer: 3,
        explain: "Đây là N+1: chi phí nằm ở số lượt đi về, không phải ở từng câu. `id` đã là khoá chính nên có index sẵn. Chạy song song chỉ chiếm hết pool của người khác. Cache vẫn là 100 lượt đi về, chỉ đổi sang Redis."
      },
      {
        q: "API GraphQL dùng một DataLoader tạo lúc khởi động server. Người dùng đổi tên xong vẫn thấy tên cũ mãi. Vì sao?",
        options: [
          "Cache của DataLoader sống theo server, phải tạo mới cho mỗi request",
          "DataLoader lưu cache trong Redis nên phải đặt thêm TTL ngắn",
          "Hàm batch trả sai thứ tự nên gán nhầm tên của người khác",
          "DataLoader chỉ gom truy vấn đọc, không thấy được lệnh ghi"
        ],
        answer: 0,
        explain: "DataLoader nhớ kết quả theo khoá trong bộ nhớ của chính nó. Dùng chung cho mọi request thì dữ liệu cũ nằm đó tới khi restart, và còn có thể lộ dữ liệu giữa người dùng. Sai thứ tự thì ra tên người khác, không phải tên cũ của chính mình."
      },
      {
        q: "Trang danh sách nhanh ở máy dev nhưng mất 2 giây trên production, dù CPU database gần như rảnh. Vì sao N+1 giải thích được cả hai?",
        options: [
          "Vì ORM tự gộp truy vấn khi chạy ở chế độ development",
          "Vì dev ít dòng và DB ngay cạnh, production nhiều lượt đi về mạng",
          "Vì PostgreSQL ở máy dev cache sẵn kết quả của câu lệnh lặp lại",
          "Vì production ghi log từng truy vấn nên chậm hơn hẳn ở dev"
        ],
        answer: 1,
        explain: "Chi phí N+1 bằng số bản ghi nhân độ trễ mỗi lượt đi về. Database rảnh vì từng câu rất nhẹ, thời gian mất ở mạng. PostgreSQL cache trang dữ liệu chứ không cache kết quả truy vấn."
      }
    ]
  },

  "p04.m1.t5": {
    videos: [
      { id: "GTeCtIoV2Tw", title: "Connection Pooling in PostgresSQL with NodeJS (Performance Numbers)", channel: "Hussein Nasser", lang: "en", minutes: 12, embed: true }
    ],
    sections: [
      {
        h: "Vì sao kết nối Postgres đắt?",
        p: [
          "Mỗi kết nối tới PostgreSQL được phục vụ bởi một tiến trình backend riêng trên server, tốn bộ nhớ và CPU để khởi tạo (bắt tay TCP, TLS, xác thực). Mở kết nối mới cho mỗi request làm tăng độ trễ đáng kể.",
          "Postgres giới hạn tổng số kết nối bằng `max_connections` (mặc định 100). Vượt quá, kết nối mới bị từ chối với SQLSTATE `53300`. Trong log hãy tìm đúng hai câu này: `sorry, too many clients already` và `remaining connection slots are reserved for roles with the SUPERUSER attribute` (người dùng thường gặp câu sau trước, vì 3 chỗ cuối dành cho superuser). Tăng con số lên vài nghìn thường không phải giải pháp, vì nhiều tiến trình cạnh tranh CPU và bộ nhớ làm hiệu năng tụt."
        ]
      },
      {
        h: "Pool trong ứng dụng",
        p: [
          "Connection pool giữ sẵn một số kết nối mở và cho các request mượn rồi trả lại. Driver `pg` (node-postgres), Prisma, TypeORM đều có pool. Khi mọi kết nối đang bận, request mới phải xếp hàng chờ đến khi có kết nối rảnh hoặc hết thời gian chờ.",
          "Bài toán hay gặp khi scale: mỗi replica có pool riêng. 10 pod × pool 20 = 200 kết nối, vượt `max_connections = 100`. Phải tính cả lúc rolling deploy, khi pod cũ và pod mới cùng chạy. Ví dụ: `max_connections` 100, chừa 3 cho superuser và 7 cho migration, cron, người trực vào xem; còn 90. API 6 pod, deploy thêm tối đa 2 pod mới, vậy lúc đông nhất có 8 pod: pool mỗi pod không quá 90 / 8 = 11,25, làm tròn xuống 11.",
          "Pool lớn hơn không có nghĩa nhanh hơn. DB chỉ có số lõi CPU nhất định; một pool nhỏ vừa phải thường cho throughput tốt hơn một pool khổng lồ. Hãy đo bằng load test thay vì đoán."
        ],
        code: {
          lang: "typescript",
          file: "db.ts",
          src: `import { Pool } from 'pg';

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,                        // tối đa 10 kết nối cho mỗi instance
  idleTimeoutMillis: 30_000,      // đóng kết nối rảnh sau 30s
  connectionTimeoutMillis: 5_000, // chờ tối đa 5s để mượn kết nối
});

export async function getCustomer(id: string) {
  // pool.query: mượn một kết nối, chạy, trả lại ngay
  const { rows } = await pool.query('SELECT id, email FROM customers WHERE id = $1', [id]);
  return rows[0] ?? null;
}`
        }
      },
      {
        h: "PgBouncer: pool dùng chung ở giữa",
        p: [
          "PgBouncer là proxy nhẹ đứng giữa ứng dụng và Postgres. Hàng nghìn kết nối client tới PgBouncer được dồn vào một số ít kết nối thật tới DB. Nó đặc biệt hữu ích khi có nhiều replica, serverless function, hoặc nhiều service dùng chung một DB. Các dịch vụ managed thường có sẵn tính năng tương tự (ví dụ RDS Proxy)."
        ],
        list: [
          "Session mode: client giữ một kết nối server suốt phiên. An toàn nhất nhưng ít tiết kiệm.",
          "Transaction mode: kết nối server chỉ gán cho client trong một transaction. Tiết kiệm nhất và phổ biến nhất, nhưng các tính năng gắn với session như `SET` (không phải `SET LOCAL`), `LISTEN`, advisory lock mức session sẽ không hoạt động đúng (gửi `NOTIFY` thì được, `LISTEN` thì không). Prepared statement ở mức giao thức, thứ driver hay dùng, chạy được từ PgBouncer 1.21; `max_prepared_statements` nay mặc định 200, bản cũ hơn 1.21 phải tắt prepared statement ở driver.",
          "Statement mode: gán theo từng câu lệnh, không hỗ trợ transaction nhiều câu lệnh."
        ],
        code: {
          lang: "ini",
          file: "pgbouncer.ini",
          src: `[databases]
app = host=10.0.0.5 port=5432 dbname=app

[pgbouncer]
listen_addr = 0.0.0.0
listen_port = 6432
auth_type = scram-sha-256
auth_file = /etc/pgbouncer/userlist.txt
pool_mode = transaction
max_client_conn = 2000
default_pool_size = 20`
        }
      }
    ],
    summary: [
      "Mỗi kết nối Postgres là một tiến trình; mở kết nối đắt và bị giới hạn bởi max_connections.",
      "Pool trong ứng dụng tái sử dụng kết nối; tổng pool của mọi replica phải nhỏ hơn max_connections.",
      "Pool lớn không đồng nghĩa nhanh hơn; hãy load test để chọn kích thước.",
      "PgBouncer transaction mode tiết kiệm kết nối nhất nhưng không hỗ trợ tính năng mức session."
    ],
    pitfalls: [
      "Scale từ 3 lên 20 pod mà không giảm pool size, DB báo `sorry, too many clients already` giữa giờ cao điểm. Triệu chứng: pod mới không lên được, pod cũ lỗi ngẫu nhiên. Tính tổng kết nối trước khi scale.",
      "Dùng `SET search_path` hoặc advisory lock mức session qua PgBouncer transaction mode, lệnh có thể áp dụng cho client khác. Dùng `SET LOCAL` trong transaction hoặc session mode.",
      "Giữ kết nối trong lúc gọi API bên ngoài bên trong transaction, pool cạn nhanh. Tách I/O ngoài ra khỏi transaction."
    ],
    quiz: [
      {
        q: "8 replica, mỗi replica pool 15, `max_connections = 100`. Bình thường chạy tốt. Giờ cao điểm sẽ thấy gì?",
        options: [
          "PostgreSQL tự nâng giới hạn lên 120 rồi hạ xuống sau",
          "PostgreSQL chia đều, mỗi replica còn 12 kết nối",
          "Một phần request lỗi 53300 vì kết nối mới bị từ chối",
          "Mọi truy vấn vẫn chạy nhưng chậm hơn khoảng 20%"
        ],
        answer: 2,
        explain: "8 × 15 = 120 vượt 100. Pool chỉ mở thêm kết nối khi bận nên bình thường không lộ ra. PostgreSQL không biết gì về pool của ứng dụng, tới giới hạn là từ chối. Giảm pool, giảm replica, hoặc đặt PgBouncer ở giữa."
      },
      {
        q: "Chuyển ứng dụng qua PgBouncer transaction mode. Tính năng nào đang dùng sẽ hỏng?",
        options: [
          "Truy vấn theo khoá chính qua `pool.query`",
          "Transaction BEGIN ... COMMIT nhiều câu lệnh",
          "`INSERT ... RETURNING id` khi tạo đơn hàng",
          "`pg_advisory_lock` giữ qua nhiều transaction"
        ],
        answer: 3,
        explain: "Hết mỗi transaction, kết nối thật được trả về cho client khác, nên thứ gắn với phiên (advisory lock mức session, LISTEN, SET) không còn là của bạn. Transaction nhiều câu vẫn chạy trọn trên một kết nối."
      },
      {
        q: "Có người đề nghị đặt `max_connections = 5000` để khỏi lo hết kết nối. Vì sao không nên?",
        options: [
          "Mỗi kết nối là một tiến trình, quá nhiều thì tranh CPU và RAM",
          "PostgreSQL chặn cứng, không cho đặt quá 1.000 kết nối",
          "Driver `pg` chỉ mở được tối đa 100 kết nối mỗi ứng dụng",
          "Kết nối thứ 101 trở đi chỉ đọc được, không ghi được dữ liệu"
        ],
        answer: 0,
        explain: "Đặt được, nhưng hàng nghìn tiến trình tranh nhau vài lõi CPU làm mọi truy vấn chậm đi. Database chỉ xử lý song song hiệu quả cỡ vài lần số lõi. Cho nhiều client dùng chung ít kết nối bằng pool và PgBouncer."
      }
    ]
  },

  "p04.m1.t6": {
    videos: [
      { id: "oJj-pltxBUM", title: "PostgreSQL Partitioning Tutorial", channel: "Code with Lucian", lang: "en", minutes: 12, embed: true }
    ],
    sections: [
      {
        h: "Streaming vs logical replication",
        p: [
          "Một máy chủ PostgreSQL duy nhất là điểm chết: ổ đĩa hỏng là cả hệ thống dừng. Replication giữ thêm bản sao dữ liệu trên máy khác, vừa để dự phòng (HA) vừa để chia tải đọc.",
          "Streaming replication (physical) gửi luồng WAL, tức nhật ký ghi trước của primary, sang standby. Standby phát lại WAL nên là bản sao vật lý của cả cluster, chỉ cho đọc (hot standby). Cách dựng phổ biến: `pg_basebackup -R` để sao chép dữ liệu và tự tạo file `standby.signal` cùng `primary_conninfo`. Mặc định streaming replication là bất đồng bộ; muốn đồng bộ thì đặt `synchronous_standby_names`.",
          "Logical replication gửi thay đổi ở mức dòng theo mô hình publish/subscribe (`CREATE PUBLICATION` ở nguồn, `CREATE SUBSCRIPTION` ở đích). Chọn được từng bảng, chạy được giữa hai major version nên hay dùng để nâng cấp gần như không downtime. Nó không sao chép DDL: bạn phải tự tạo schema ở đích. Hai điểm tuỳ phiên bản: tới PostgreSQL 18, nguồn phải đặt `wal_level = logical` và giá trị sequence không được sao chép; từ 19, server tự bật mức logical khi có slot, và có lệnh `ALTER SUBSCRIPTION ... REFRESH SEQUENCES` để kéo sequence sang trước khi chuyển ghi."
        ]
      },
      {
        h: "Replication lag và failover",
        p: [
          "Với replication bất đồng bộ, standby luôn chậm hơn primary một chút. Đó là replication lag: người dùng vừa lưu xong mà đọc từ replica có thể chưa thấy. Hãy theo dõi lag bằng view `pg_stat_replication` trên primary (cột `write_lag`, `flush_lag`, `replay_lag`) và đặt cảnh báo khi lag vượt ngưỡng.",
          "PostgreSQL tự nó không có failover tự động: standby chỉ lên làm primary khi có người chạy `pg_ctl promote` hoặc `SELECT pg_promote()`. Trong thực tế có hai hướng:"
        ],
        list: [
          "Dùng dịch vụ managed (Amazon RDS/Aurora, Cloud SQL, Azure Database for PostgreSQL): bật chế độ HA/Multi-AZ, nhà cung cấp lo phát hiện lỗi và chuyển endpoint.",
          "Tự vận hành với Patroni: mỗi node chạy một agent, dùng etcd/Consul để bầu leader, tránh hai primary cùng nhận ghi (split-brain). Ứng dụng kết nối qua HAProxy trỏ đúng leader.",
          "Dù chọn hướng nào, ứng dụng phải chịu được khoảng mất kết nối khi failover. Con số tuỳ dịch vụ: tài liệu AWS ghi RDS Multi-AZ DB instance thường mất 60 đến 120 giây. Retry ba lần trong 2 giây sẽ hết lượt trước khi database trở lại. Hãy đo bằng một lần failover thử, rồi chọn: trả 503 kèm `Retry-After`, và làm thao tác ghi idempotent để client gọi lại được."
        ],
        code: {
          lang: "sql",
          file: "replication-lag.sql",
          src: `-- Chạy trên primary: mỗi standby một dòng
SELECT application_name, state, sync_state,
       write_lag, flush_lag, replay_lag
FROM pg_stat_replication;

-- Chạy trên standby: lần phát lại giao dịch gần nhất cách đây bao lâu
SELECT now() - pg_last_xact_replay_timestamp() AS replay_delay;`
        }
      },
      {
        h: "Declarative partitioning và dọn dữ liệu cũ",
        p: [
          "Bảng nhật ký sự kiện lên hàng trăm triệu dòng thì index phình to và `DELETE` dữ liệu cũ sinh rất nhiều dòng chết. Declarative partitioning chia bảng thành nhiều bảng con theo khoảng giá trị, thường theo tháng. Planner bỏ qua partition không liên quan (partition pruning), còn xoá dữ liệu cũ chỉ là tách rồi `DROP` cả partition.",
          "Đánh đổi phải biết trước: primary key và unique của bảng partition buộc phải chứa cột partition key. Khoá chính thành `(id, created_at)`, nên `id` không còn được bảo đảm duy nhất trên toàn bảng, và bảng khác không tạo được khoá ngoại trỏ tới riêng `id` (lỗi `42830`). Vì vậy partition hợp với log, sự kiện, số đo; bảng `orders` đang được `order_items` trỏ tới thì cân nhắc kỹ.",
          "Cận dưới `FROM` được tính vào partition, cận trên `TO` thì không. `DETACH PARTITION ... CONCURRENTLY` chỉ giữ khoá nhẹ nên không chặn truy vấn đang chạy, nhưng không được chạy trong transaction block và không dùng được khi bảng có partition DEFAULT."
        ],
        code: {
          lang: "sql",
          file: "partition_events.sql",
          src: `CREATE TABLE order_events (
  id         bigint GENERATED ALWAYS AS IDENTITY,
  order_id   bigint NOT NULL REFERENCES orders(id),
  kind       text NOT NULL,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (id, created_at)          -- phải chứa partition key
) PARTITION BY RANGE (created_at);

CREATE TABLE order_events_2026_04 PARTITION OF order_events
  FOR VALUES FROM ('2026-04-01 00:00+07') TO ('2026-05-01 00:00+07');
CREATE TABLE order_events_2026_05 PARTITION OF order_events
  FOR VALUES FROM ('2026-05-01 00:00+07') TO ('2026-06-01 00:00+07');

-- Index tạo trên bảng cha sẽ tự có ở mọi partition
CREATE INDEX order_events_order_idx ON order_events (order_id, created_at);

INSERT INTO order_events (order_id, kind, created_at) VALUES (7, 'paid', '2026-05-02 10:06+07');
INSERT INTO order_events (order_id, kind, created_at) VALUES (7, 'shipped', '2026-06-01 08:00+07');
-- LỖI 23514 no partition of relation "order_events" found for row

-- Chỉ chạm một partition
EXPLAIN SELECT * FROM order_events WHERE created_at >= '2026-05-01 00:00+07';

-- Dọn dữ liệu cũ: chạy riêng từng lệnh, ngoài transaction
ALTER TABLE order_events DETACH PARTITION order_events_2026_04 CONCURRENTLY;
DROP TABLE order_events_2026_04;   -- hoặc pg_dump ra kho lưu trữ trước khi xoá`
        }
      }
    ],
    summary: [
      "Streaming replication sao chép cả cluster qua WAL, mặc định bất đồng bộ; logical replication chọn được từng bảng và chạy được giữa các major version.",
      "Replication lag là bình thường với bất đồng bộ; theo dõi bằng `pg_stat_replication` và định tuyến read-your-writes về primary.",
      "PostgreSQL không tự failover; dùng HA của dịch vụ managed hoặc Patroni kèm kho đồng thuận như etcd.",
      "Declarative partitioning theo thời gian giúp pruning khi truy vấn và xoá dữ liệu cũ bằng cách bỏ cả partition.",
      "`DETACH PARTITION ... CONCURRENTLY` không chặn truy vấn nhưng phải chạy ngoài transaction và không có partition DEFAULT."
    ],
    pitfalls: [
      "Tự viết script \"thấy primary chết thì promote standby\" không có cơ chế đồng thuận, dẫn tới split-brain với hai primary cùng nhận ghi. Dùng Patroni hoặc HA của dịch vụ managed.",
      "Dùng logical replication để nâng cấp rồi cutover mà quên đồng bộ sequence, bản ghi mới bị trùng khoá chính. Triệu chứng: `duplicate key value violates unique constraint` ngay đơn đầu tiên sau khi chuyển. Cập nhật sequence bằng `setval` (hoặc `REFRESH SEQUENCES` từ bản 19) trước khi chuyển ghi.",
      "Chỉ tạo partition cho vài tháng đầu, đến tháng mới thì `INSERT` lỗi vì không có partition nào khớp. Tạo trước partition cho các kỳ sắp tới bằng job định kỳ (hoặc pg_partman) và cảnh báo khi thiếu."
    ],
    quiz: [
      {
        q: "Bạn cần nâng PostgreSQL 17 lên 18 cho database 800 GB, chỉ được dừng ghi vài phút. Vì sao chọn logical replication chứ không phải streaming?",
        options: [
          "Vì nó tạo được bản sao vật lý đầy đủ của cả cluster",
          "Vì nó chạy được giữa hai major version khác nhau",
          "Vì nó tự sao chép cả thay đổi schema sang bản mới",
          "Vì nó bắt primary chờ bản sao ghi xong mới commit"
        ],
        answer: 1,
        explain: "Streaming replication sao chép WAL ở mức vật lý nên hai bên phải cùng major version. Logical gửi thay đổi từng dòng nên bản 17 đổ sang 18 được, đuổi kịp rồi mới chuyển ghi. Nó không sao chép DDL: phải tạo schema ở đích và để ý sequence. Chờ xác nhận là việc của synchronous replication."
      },
      {
        q: "Primary PostgreSQL tự quản lý bị sập. Điều gì xảy ra nếu bạn chỉ có streaming replication mà không có công cụ nào khác?",
        options: [
          "Standby tự lên làm primary sau khoảng thời gian chờ mặc định",
          "Ứng dụng tự chuyển kết nối sang standby nhờ driver pg",
          "Standby vẫn chỉ đọc cho đến khi có người hoặc công cụ promote nó",
          "Standby tự dừng hẳn để tránh xảy ra tình trạng split-brain"
        ],
        answer: 2,
        explain: "PostgreSQL không có failover tự động; standby chỉ thoát chế độ standby khi chạy `pg_ctl promote` hoặc `pg_promote()`. Vì vậy cần Patroni hoặc HA của dịch vụ managed để tự phát hiện lỗi và promote."
      },
      {
        q: "Vì sao partition theo tháng giúp xoá dữ liệu cũ hiệu quả hơn `DELETE ... WHERE created_at < ...`?",
        options: [
          "Tách và bỏ cả partition, không để lại dead tuple cho VACUUM",
          "DELETE trên bảng partition sẽ tự động bị PostgreSQL chặn lại",
          "Partition tự xoá dữ liệu cũ khi hết khoảng thời gian đã khai báo",
          "Partition nén dữ liệu cũ lại nên không cần phải xoá đi nữa"
        ],
        answer: 0,
        explain: "DETACH rồi DROP một partition là thao tác trên metadata và file, nhanh và không sinh dead tuple như DELETE hàng triệu dòng. PostgreSQL không tự xoá hay tự nén partition, và DELETE vẫn chạy bình thường trên bảng partition."
      }
    ]
  },

  "p04.m2.t0": {
    videos: [
      { id: "GAe5oB742dw", title: "ACID Properties in Databases With Examples", channel: "ByteByteGo", lang: "en", minutes: 5, embed: true },
      { id: "s3hKYMOpp3E", title: "Write-Ahead Logs. The secret to fast database queries.", channel: "Ben Dicken", lang: "en", minutes: 11, embed: true }
    ],
    sections: [
      {
        h: "Transaction và bốn chữ ACID",
        p: [
          "Transaction gom nhiều câu lệnh thành một đơn vị: hoặc tất cả thành công, hoặc không có gì xảy ra. Shop có ví điện tử: chuyển 500.000đ từ ví của An sang ví của Bình cần hai lệnh UPDATE. Nếu server sập giữa chừng, không được phép An bị trừ tiền mà Bình không được cộng.",
          "ACID là bốn tính chất mà transaction trong Postgres đảm bảo:"
        ],
        list: [
          "Atomicity (nguyên tử): tất cả hoặc không gì cả. Lỗi ở bất kỳ câu lệnh nào thì `ROLLBACK` huỷ mọi thay đổi.",
          "Consistency (nhất quán): transaction đưa DB từ trạng thái hợp lệ này sang trạng thái hợp lệ khác, không vi phạm constraint (FK, CHECK, UNIQUE). Phần \"hợp lệ theo nghiệp vụ\" vẫn là trách nhiệm của bạn.",
          "Isolation (cô lập): các transaction đồng thời không thấy trạng thái dở dang của nhau, mức độ cụ thể tùy isolation level.",
          "Durability (bền vững): đã `COMMIT` thành công thì dữ liệu không mất kể cả khi mất điện ngay sau đó."
        ],
        code: {
          lang: "sql",
          file: "transfer.sql",
          src: `CREATE TABLE wallets (
  id          bigint PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  balance     numeric(12,2) NOT NULL CONSTRAINT wallets_balance_check CHECK (balance >= 0)
);
CREATE TABLE wallet_transfers (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  from_id bigint NOT NULL REFERENCES wallets(id),
  to_id   bigint NOT NULL REFERENCES wallets(id),
  amount  numeric(12,2) NOT NULL CHECK (amount > 0)
);
INSERT INTO wallets VALUES (1, 1, 800000), (2, 2, 0);

BEGIN;
UPDATE wallets SET balance = balance - 500000 WHERE id = 1;
UPDATE wallets SET balance = balance + 500000 WHERE id = 2;
INSERT INTO wallet_transfers (from_id, to_id, amount) VALUES (1, 2, 500000);
COMMIT;

-- Lần hai không đủ tiền: CHECK chặn câu đầu, cả transaction coi như hỏng
BEGIN;
UPDATE wallets SET balance = balance - 500000 WHERE id = 1;  -- LỖI 23514
UPDATE wallets SET balance = balance + 500000 WHERE id = 2;  -- LỖI 25P02 transaction đã bị huỷ, câu nào cũng bị từ chối
ROLLBACK;

SELECT id, balance FROM wallets ORDER BY id;  -- 300000 và 500000`
        }
      },
      {
        h: "WAL: bí mật của Durability và Atomicity",
        p: [
          "Postgres dùng Write-Ahead Log (WAL): mọi thay đổi được ghi vào nhật ký tuần tự trước khi ghi vào file dữ liệu. Khi `COMMIT`, Postgres chỉ cần đảm bảo bản ghi WAL đã được flush xuống đĩa (fsync), còn các trang dữ liệu có thể ghi sau qua checkpoint.",
          "Ghi tuần tự vào WAL nhanh hơn nhiều so với ghi ngẫu nhiên vào nhiều trang dữ liệu. Khi server sập, lúc khởi động lại Postgres đọc WAL từ checkpoint gần nhất và phát lại (redo) để khôi phục trạng thái đã commit. Transaction chưa commit không được coi là có hiệu lực.",
          "WAL còn là nền tảng của replication (streaming WAL sang replica) và PITR (lưu trữ WAL để khôi phục về một thời điểm bất kỳ). Tham số `synchronous_commit = off` giúp commit nhanh hơn nhưng có thể mất vài transaction cuối khi sập; chỉ dùng cho dữ liệu chấp nhận mất."
        ]
      },
      {
        h: "Transaction trong code ứng dụng",
        p: [
          "Transaction gắn với MỘT kết nối. `pool.query('BEGIN')` rồi `pool.query('UPDATE ...')` có thể chạy trên hai kết nối khác nhau: câu UPDATE tự commit một mình, còn kết nối kia mở transaction rồi bỏ đó. Phải mượn hẳn một client bằng `pool.connect()`, chạy hết trên client đó, và trả lại trong `finally`.",
          "Viết khung này một lần rồi dùng lại. Quên `ROLLBACK` thì kết nối về pool trong trạng thái hỏng, request sau mượn trúng nó nhận lỗi `25P02` khó hiểu. Quên `release()` thì sau vài chục request pool cạn, mọi thứ treo.",
          "Với Prisma, `prisma.$transaction(async (tx) => { ... })` làm đúng việc này; nhớ gọi qua `tx`, gọi nhầm `prisma` là câu lệnh chạy ngoài transaction. Giữ transaction ngắn: không gọi API bên ngoài, không chờ người dùng ở bên trong."
        ],
        code: {
          lang: "typescript",
          file: "with-transaction.ts",
          src: `import type { Pool, PoolClient } from 'pg';

export async function withTransaction<T>(pool: Pool, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err; // không nuốt lỗi: người gọi cần biết để trả 409 hay 500
  } finally {
    client.release();
  }
}

await withTransaction(pool, async (c) => {
  await c.query('UPDATE wallets SET balance = balance - $1 WHERE id = $2', [amount, fromId]);
  await c.query('UPDATE wallets SET balance = balance + $1 WHERE id = $2', [amount, toId]);
  await c.query('INSERT INTO wallet_transfers (from_id, to_id, amount) VALUES ($1, $2, $3)', [fromId, toId, amount]);
});`
        }
      }
    ],
    summary: [
      "Transaction đảm bảo nhiều câu lệnh thành công hoặc thất bại cùng nhau.",
      "ACID: Atomicity, Consistency, Isolation, Durability.",
      "WAL ghi thay đổi trước vào nhật ký tuần tự; commit chỉ cần WAL đã xuống đĩa; khi sập thì phát lại WAL.",
      "WAL cũng là nền tảng cho replication và PITR.",
      "Giữ transaction ngắn và dùng API transaction của ORM để đảm bảo cùng một kết nối."
    ],
    pitfalls: [
      "Gửi `BEGIN` và `COMMIT` bằng các lời gọi `pool.query` riêng lẻ: lúc vắng khách pool đưa cùng một kết nối nên chạy đúng, lúc đông thì tiền bị trừ mà không được cộng. Mượn client bằng `pool.connect()`, hoặc dùng API transaction của ORM.",
      "Gọi cổng thanh toán bên trong transaction DB: transaction kéo dài, giữ lock, và nếu rollback thì tiền đã trừ bên ngoài không quay lại. Tách thành các bước có trạng thái rõ ràng.",
      "Tắt `fsync` để \"tăng tốc\" trên production: sập điện có thể làm hỏng dữ liệu. Không bao giờ tắt fsync ngoài môi trường test.",
      "`UPDATE` ví nhận trúng 0 dòng (sai id) không phải là lỗi: transaction vẫn commit và tiền biến mất. Kiểm tra `rowCount === 1` cho từng câu quan trọng rồi chủ động `throw`."
    ],
    quiz: [
      {
        q: "API vừa trả 201 “đã đặt hàng” thì máy chủ database mất điện. Bật lại, đơn hàng còn không, nhờ đâu?",
        options: [
          "Không chắc, tuỳ trang dữ liệu đã được ghi chưa",
          "Còn, vì RAM của database được giữ khi mất điện",
          "Không, đơn trong transaction cuối luôn bị mất",
          "Còn, vì WAL đã xuống đĩa trước khi COMMIT trả về"
        ],
        answer: 3,
        explain: "Đây là Durability. COMMIT chỉ trả về khi bản ghi WAL đã flush xuống đĩa; lúc khởi động lại PostgreSQL phát lại WAL. Trang dữ liệu chưa kịp ghi cũng không sao. Ngoại lệ là khi bạn tự đặt `synchronous_commit = off`."
      },
      {
        q: "Mỗi COMMIT phải xuống đĩa mà PostgreSQL vẫn commit được hàng nghìn lần mỗi giây. Vì sao?",
        options: [
          "Vì chỉ phải ghi nối tiếp vào WAL, trang dữ liệu ghi sau",
          "Vì WAL nằm trong RAM và chỉ xuống đĩa mỗi phút một lần",
          "Vì WAL được nén nên mỗi commit chỉ ghi vài bit xuống đĩa",
          "Vì constraint được bỏ qua lúc commit và kiểm tra lại sau"
        ],
        answer: 0,
        explain: "Ghi nối tiếp một file nhanh hơn ghi rải rác nhiều trang. Trang dữ liệu được checkpoint ghi sau. WAL phải xuống đĩa thật thì mới có Durability, còn constraint được kiểm tra ngay khi chạy câu lệnh."
      },
      {
        q: "Trong BEGIN, câu UPDATE thứ nhất chạy được, câu thứ hai vi phạm CHECK. Code bắt lỗi, bỏ qua, rồi gửi COMMIT. Kết quả?",
        options: [
          "UPDATE thứ nhất được lưu, UPDATE thứ hai thì không",
          "Không gì được lưu, COMMIT lúc này thành ROLLBACK",
          "Cả hai được lưu vì COMMIT ghi đè trạng thái lỗi",
          "Transaction treo cho tới khi có người gửi ROLLBACK"
        ],
        answer: 1,
        explain: "Sau một lỗi, transaction ở trạng thái aborted và chỉ có thể huỷ. COMMIT không báo lỗi mà trả về chữ `ROLLBACK`, nên code không kiểm tra sẽ tưởng đã lưu. Muốn bỏ qua một lỗi cục bộ thì dùng SAVEPOINT."
      }
    ]
  },

  "p04.m2.t1": {
    videos: [
      { id: "VWXZUWzT46U", title: "Section 112: LÀM CHỦ MYSQL - 4 mức độ cô lập trong Transaction, hiệu suất NHANH hay CHẬM tùy bạn...", channel: "Tips Javascript", lang: "vi", minutes: 26, embed: true },
      { id: "G8wDjV0N9tk", title: "Transaction Isolation Levels With PostgreSQL as an example", channel: "mkdev", lang: "en", minutes: 8, embed: true }
    ],
    sections: [
      {
        h: "Các hiện tượng khi chạy đồng thời",
        p: [
          "Khi nhiều transaction chạy cùng lúc, có thể xảy ra các hiện tượng bất thường. Chuẩn SQL định nghĩa isolation level dựa trên việc cho phép hay chặn các hiện tượng này."
        ],
        list: [
          "Dirty read: đọc dữ liệu của transaction khác chưa commit. Postgres không bao giờ cho phép, kể cả khi bạn đặt `READ UNCOMMITTED` (nó hoạt động như Read Committed).",
          "Non-repeatable read: đọc cùng một dòng hai lần trong một transaction nhưng ra giá trị khác, vì transaction khác đã commit thay đổi ở giữa.",
          "Phantom read: chạy lại cùng truy vấn điều kiện và thấy thêm/bớt dòng.",
          "Lost update: hai transaction cùng đọc giá trị, cùng tính toán trong code rồi ghi đè, cập nhật của một bên bị mất.",
          "Write skew: hai transaction đọc cùng tập dữ liệu, mỗi bên ghi vào dòng khác nhau, kết quả chung vi phạm quy tắc nghiệp vụ (ví dụ cả hai bác sĩ cùng xin nghỉ ca trực)."
        ]
      },
      {
        h: "Tự tái hiện bằng hai cửa sổ psql",
        p: [
          "Mở hai cửa sổ, mỗi cửa sổ chạy `docker exec -it shop-db psql -U postgres -d shop`. Gõ lần lượt theo thứ tự thời gian từ trên xuống. Nhìn tận mắt một lần rồi các tên gọi kia mới có nghĩa.",
          "Lost update: hai người cùng mua chuột (id 4, còn 3 cái), mỗi người một cái, mà kho chỉ giảm 1."
        ],
        code: {
          lang: "text",
          file: "lost-update.txt",
          src: `      Phiên A                                    Phiên B
 1    BEGIN;
 2    SELECT stock FROM products WHERE id = 4;
      -- 3
 3                                               BEGIN;
 4                                               SELECT stock FROM products WHERE id = 4;
                                                 -- 3
 5    UPDATE products SET stock = 2 WHERE id = 4;
 6                                               UPDATE products SET stock = 2 WHERE id = 4;
                                                 -- treo, chờ A
 7    COMMIT;
 8                                               -- UPDATE 1
                                                 COMMIT;
 Kết quả: bán 2 cái, stock = 2 (đúng ra phải là 1).

 Làm lại với BEGIN ISOLATION LEVEL REPEATABLE READ ở cả hai phiên, bước 8 của B thành:
 ERROR:  could not serialize access due to concurrent update      (SQLSTATE 40001)
 B phải ROLLBACK, chạy lại từ đầu, đọc thấy stock = 2 rồi mới trừ tiếp.`
        }
      },
      {
        h: "Write skew: mỗi người sửa một dòng khác nhau",
        p: [
          "Quy tắc: ca trực phải còn ít nhất một người. An và Bình cùng đang trực, cùng xin nghỉ trong một lúc. Mỗi phiên đếm thấy 2 người, thấy còn dư nên cho nghỉ. Hai phiên sửa hai dòng khác nhau nên không ai chờ ai, và Repeatable Read cũng không báo lỗi gì.",
          "Đã chạy thật: Repeatable Read cho cả hai commit, còn 0 người trực. Serializable cho một bên commit, bên kia nhận `could not serialize access due to read/write dependencies among transactions` (cũng là `40001`).",
          "Trong Task API có đúng tình huống này: luật “mỗi project tối đa 5 task doing” được kiểm bằng cách đếm rồi mới sửa. Hai request cùng đếm thấy 4 thì project có 6 task doing."
        ],
        code: {
          lang: "text",
          file: "write-skew.txt",
          src: `      Phiên A (REPEATABLE READ)                  Phiên B (REPEATABLE READ)
 1    SELECT count(*) FROM shifts WHERE on_duty;
      -- 2
 2                                               SELECT count(*) FROM shifts WHERE on_duty;
                                                 -- 2
 3    UPDATE shifts SET on_duty = false WHERE name = 'An';
 4                                               UPDATE shifts SET on_duty = false WHERE name = 'Bình';
 5    COMMIT;
 6                                               COMMIT;
 Kết quả: 0 người trực. Với SERIALIZABLE, bước 6 (hoặc 4) lỗi 40001.`
        }
      },
      {
        h: "Ba mức trong PostgreSQL",
        p: [
          "Ở Repeatable Read và Serializable, ứng dụng phải sẵn sàng retry toàn bộ transaction khi gặp lỗi serialization. Đây không phải bug mà là cơ chế hoạt động bình thường."
        ],
        list: [
          "Read Committed (mặc định): mỗi câu lệnh thấy snapshot tại thời điểm câu lệnh đó bắt đầu. Chặn dirty read nhưng cho phép non-repeatable read, phantom và lost update kiểu đọc-rồi-ghi trong code.",
          "Repeatable Read: cả transaction dùng một snapshot lấy ở câu lệnh đầu tiên. Trong Postgres (snapshot isolation) mức này chặn cả non-repeatable read lẫn phantom read. Nếu bạn cập nhật một dòng đã bị transaction khác thay đổi và commit sau snapshot, Postgres báo lỗi `could not serialize access due to concurrent update` (SQLSTATE `40001`). Vẫn có thể bị write skew.",
          "Serializable: dùng SSI (Serializable Snapshot Isolation), đảm bảo kết quả như thể các transaction chạy tuần tự, chặn cả write skew. Đổi lại có thể báo lỗi `40001` bất cứ lúc nào có xung đột nguy hiểm."
        ]
      },
      {
        h: "Ví dụ và cách chọn",
        p: [
          "Với đa số API, Read Committed kết hợp câu lệnh nguyên tử (`UPDATE ... SET stock = stock - 1 WHERE stock > 0`) hoặc khoá tường minh là đủ. Dùng Repeatable Read cho báo cáo cần nhìn dữ liệu nhất quán qua nhiều truy vấn. Dùng Serializable cho quy tắc trải trên nhiều dòng, dễ bị write skew, kèm cơ chế chạy lại."
        ],
        code: {
          lang: "sql",
          file: "isolation.sql",
          src: `-- Báo cáo cần mọi truy vấn cùng một snapshot
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT COUNT(*) FROM orders WHERE status = 'paid';
SELECT SUM(total) FROM orders WHERE status = 'paid';
COMMIT;

-- Lost update ở Read Committed: SAI khi làm trong code
--   stock = SELECT stock ...; UPDATE ... SET stock = <stock - 1>
-- ĐÚNG: để DB tính nguyên tử
UPDATE products SET stock = stock - 1
WHERE id = 7 AND stock > 0
RETURNING stock;`
        }
      },
      {
        h: "Cùng tên mức, khác hành vi: MySQL InnoDB",
        p: [
          "Mức mặc định của MySQL InnoDB là Repeatable Read, nhưng nó không báo lỗi như PostgreSQL. `SELECT` thường đọc snapshot cũ, còn `UPDATE` ghi lên phiên bản mới nhất. Kịch bản đọc 3, tính 2, ghi 2 ở trên vì vậy mất cập nhật trong im lặng dù đang ở Repeatable Read.",
          "Nên khi ai đó nói “dùng Repeatable Read là hết lost update”, câu hỏi đúng là “trên database nào”. Cách an toàn ở cả hai nơi: `UPDATE ... SET stock = stock - 1 WHERE stock > 0`, hoặc `SELECT ... FOR UPDATE`."
        ]
      }
    ],
    summary: [
      "Mức mặc định của PostgreSQL là Read Committed; dirty read không bao giờ xảy ra trong Postgres.",
      "Repeatable Read trong Postgres là snapshot isolation: chặn non-repeatable read và phantom, báo lỗi 40001 khi cập nhật đồng thời cùng dòng.",
      "Serializable (SSI) chặn cả write skew nhưng cần retry khi gặp lỗi 40001.",
      "Lost update thường đến từ đọc-tính-ghi trong code; sửa bằng UPDATE nguyên tử, lock hoặc optimistic locking."
    ],
    pitfalls: [
      "Nâng lên Serializable nhưng không viết logic retry, người dùng nhận lỗi 500 ngẫu nhiên khi tải cao. Bắt SQLSTATE `40001` và thử lại vài lần có backoff.",
      "Đọc số dư bằng SELECT, cộng trừ trong TypeScript rồi UPDATE giá trị mới ở Read Committed: mất cập nhật khi có request đồng thời.",
      "Chuyển dự án từ PostgreSQL sang MySQL và giữ nguyên code dựa vào lỗi `40001`: InnoDB ở Repeatable Read không báo lỗi khi hai bên cùng đọc rồi ghi đè, tồn kho lệch dần mà log sạch bong."
    ],
    quiz: [
      {
        q: "Trong một transaction bạn đọc `stock` hai lần, lần đầu ra 5, lần sau ra 4, code không sửa gì ở giữa. Vì sao PostgreSQL cho phép?",
        options: [
          "Vì bạn đọc phải dữ liệu chưa commit của phiên khác",
          "Vì mặc định Read Committed, mỗi câu thấy snapshot mới",
          "Vì mặc định Serializable, các phiên chạy xen kẽ nhau",
          "Vì SELECT thứ hai đọc từ bản sao có độ trễ cao hơn"
        ],
        answer: 1,
        explain: "Đây là non-repeatable read: phiên khác đã commit ở giữa hai câu. PostgreSQL không bao giờ cho đọc dữ liệu chưa commit. Cần hai lần đọc giống nhau thì mở transaction ở REPEATABLE READ."
      },
      {
        q: "Ở Repeatable Read, transaction T1 cập nhật dòng mà T2 đã sửa và commit sau khi T1 lấy snapshot. Postgres làm gì?",
        options: [
          "Cho T1 ghi đè lên thay đổi của T2",
          "Báo 40001, T1 phải chạy lại từ đầu",
          "Để T1 chờ mãi tới khi T2 rollback",
          "Tự hạ T1 xuống Read Committed"
        ],
        answer: 1,
        explain: "Snapshot isolation không cho T1 ghi đè lên phiên bản mà nó không nhìn thấy, nên báo lỗi serialization. T1 có thể phải chờ T2 kết thúc trước (nếu T2 chưa commit), nhưng khi T2 commit thì T1 nhận lỗi."
      },
      {
        q: "Cách nào chống lost update khi trừ tồn kho ở Read Committed mà không cần đổi isolation level?",
        options: [
          "SELECT stock, tính stock - 1 trong code rồi UPDATE",
          "Bọc SELECT và UPDATE trong BEGIN ... COMMIT thường",
          "UPDATE ... SET stock = stock - 1 WHERE stock > 0",
          "Tạo thêm index B-tree trên cột stock"
        ],
        answer: 2,
        explain: "UPDATE với biểu thức `stock - 1` do database tính trên phiên bản mới nhất của dòng: phiên sau chờ khoá, rồi kiểm lại `stock > 0`. Bọc SELECT và UPDATE trong BEGIN thường không giúp gì, vì SELECT không khoá dòng: thử thật với 100 người mua 10 món, cách đó bán ra 96 cái."
      }
    ]
  },

  "p04.m2.t2": {
    videos: [
      { id: "URwmzTeuHdk", title: "All Postgres Locks Explained | A Deep Dive", channel: "Hussein Nasser", lang: "en", minutes: 48, embed: true }
    ],
    sections: [
      {
        h: "Row lock và SELECT ... FOR UPDATE",
        p: [
          "Khi `UPDATE` hoặc `DELETE`, Postgres tự khoá các dòng bị ảnh hưởng đến khi transaction kết thúc. Transaction khác muốn sửa cùng dòng phải chờ. Việc đọc bằng SELECT thường không bị chặn nhờ MVCC.",
          "Đôi khi bạn cần đọc rồi mới quyết định ghi, và muốn không ai sửa dòng đó trong lúc bạn đang tính toán. `SELECT ... FOR UPDATE` khoá dòng ngay lúc đọc. `FOR NO KEY UPDATE` nhẹ hơn một bậc: cũng chặn người khác sửa, nhưng không chặn việc chèn dòng con trỏ tới dòng này. Khoá `products` bằng `FOR UPDATE` thì mọi `INSERT INTO order_items` của sản phẩm đó phải chờ; dùng `FOR NO KEY UPDATE` thì không."
        ],
        code: {
          lang: "sql",
          file: "for_update.sql",
          src: `CREATE TABLE wallets (
  id          bigint PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  balance     numeric(12,2) NOT NULL CONSTRAINT wallets_balance_check CHECK (balance >= 0)
);
ALTER TABLE wallets ADD COLUMN daily_used numeric(12,2) NOT NULL DEFAULT 0;
INSERT INTO wallets (id, customer_id, balance) VALUES (1, 1, 800000);

BEGIN;
-- Khoá ví để kiểm tra hạn mức rồi mới trừ
SELECT balance, daily_used FROM wallets WHERE id = 1 FOR NO KEY UPDATE;
-- ... ứng dụng kiểm tra quy tắc nghiệp vụ ...
UPDATE wallets SET balance = balance - 200000, daily_used = daily_used + 200000
WHERE id = 1;
COMMIT;

-- Không muốn chờ: báo lỗi 55P03 ngay nếu dòng đang bị khoá
SELECT * FROM wallets WHERE id = 1 FOR UPDATE NOWAIT;`
        }
      },
      {
        h: "SKIP LOCKED: làm job queue bằng Postgres",
        p: [
          "Nhiều worker cùng lấy job từ một bảng. Nếu dùng `FOR UPDATE` thường, các worker xếp hàng chờ cùng một dòng. `FOR UPDATE SKIP LOCKED` bỏ qua các dòng đang bị worker khác khoá và lấy dòng kế tiếp, nên các worker chạy song song mà không xử lý trùng job.",
          "Đây là cơ chế đằng sau các thư viện queue dựa trên Postgres như pg-boss hay Graphile Worker. Với tải vừa phải, bạn không cần thêm Redis hay RabbitMQ.",
          "Worker có thể chết ngay sau khi nhận job (hết RAM, bị deploy đè). Job đó đã commit ở trạng thái `running` nên không câu nào chọn lại nó nữa, email của khách không bao giờ được gửi. Vì vậy phải lưu `locked_at` và nhận lại job giữ quá lâu, kèm giới hạn `attempts` để job luôn làm chết worker không quay vòng mãi."
        ],
        code: {
          lang: "sql",
          file: "job_queue.sql",
          src: `CREATE TABLE jobs (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind       text NOT NULL,
  payload    jsonb NOT NULL,
  status     text NOT NULL DEFAULT 'queued',
  run_at     timestamptz NOT NULL DEFAULT now(),
  locked_at  timestamptz,
  attempts   int NOT NULL DEFAULT 0
);
CREATE INDEX jobs_queued_idx ON jobs (run_at) WHERE status = 'queued';
INSERT INTO jobs (kind, payload)
SELECT 'order-email', jsonb_build_object('orderId', id) FROM orders;

-- Mỗi worker chạy câu này để nhận tối đa 3 job.
-- MATERIALIZED: chọn và khoá đúng một lần, LIMIT luôn được tôn trọng
WITH picked AS MATERIALIZED (
  SELECT id FROM jobs
  WHERE status = 'queued' AND run_at <= now()
  ORDER BY run_at, id
  LIMIT 3
  FOR UPDATE SKIP LOCKED
)
UPDATE jobs j
SET status = 'running', locked_at = now(), attempts = attempts + 1
FROM picked
WHERE j.id = picked.id
RETURNING j.id, j.kind, j.payload;

-- Chạy mỗi phút: job giữ quá 5 phút coi như worker đã chết
UPDATE jobs
SET status = CASE WHEN attempts >= 5 THEN 'failed' ELSE 'queued' END, locked_at = NULL
WHERE status = 'running' AND locked_at < now() - interval '5 minutes';`
        }
      },
      {
        h: "Advisory lock: khoá theo ý nghĩa của bạn",
        p: [
          "Advisory lock không gắn với dòng hay bảng nào; bạn tự chọn một số nguyên (bigint) đại diện cho \"tài nguyên\" và Postgres đảm bảo chỉ một phiên giữ nó. Ứng dụng: đảm bảo chỉ một instance chạy cron job, chỉ một tiến trình chạy migration, hoặc tuần tự hoá xử lý cho một user.",
          "Có hai loại: mức transaction (`pg_advisory_xact_lock`, tự nhả khi transaction kết thúc, an toàn hơn) và mức session (`pg_advisory_lock`, phải tự `pg_advisory_unlock`). Phiên bản `try` trả về true/false ngay thay vì chờ.",
          "Advisory lock chỉ chặn chạy CÙNG LÚC, không chặn chạy HAI LẦN. Instance A gửi báo cáo xong lúc 2:00:05 và nhả khoá; đồng hồ của B chậm 10 giây, tới lượt B thì khoá đang rảnh, báo cáo được gửi lần hai. Muốn “mỗi đêm đúng một lần” thì cần một dòng ghi lại việc đã làm, có UNIQUE bảo vệ. Cũng đừng giữ transaction mở suốt lúc job chạy hàng chục phút: nó cản VACUUM dọn dẹp cả database."
        ],
        code: {
          lang: "sql",
          file: "advisory.sql",
          src: `CREATE TABLE job_runs (
  job        text NOT NULL,
  run_date   date NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (job, run_date)
);
-- Chỉ instance chèn được dòng này mới chạy báo cáo của đêm đó; ai nhận 0 dòng thì bỏ qua
INSERT INTO job_runs (job, run_date) VALUES ('nightly-report', '2026-05-02')
ON CONFLICT DO NOTHING
RETURNING job;

-- Advisory lock: tránh hai tiến trình chồng nhau trong một việc ngắn, ví dụ chạy migration
BEGIN;
SELECT pg_try_advisory_xact_lock(hashtext('rebuild-daily-revenue'));  -- true: được làm, false: có người đang làm
COMMIT; -- khoá tự nhả`
        }
      }
    ],
    summary: [
      "UPDATE/DELETE tự khoá dòng đến cuối transaction; SELECT thường không bị chặn nhờ MVCC.",
      "`SELECT ... FOR UPDATE` khoá dòng khi đọc để thực hiện đọc-quyết-định-ghi an toàn.",
      "`FOR UPDATE SKIP LOCKED` giúp nhiều worker lấy job song song không trùng; luôn kèm `locked_at` để thu hồi job của worker đã chết.",
      "Advisory lock chỉ chống chạy chồng nhau; “đúng một lần” cần một dòng có UNIQUE."
    ],
    pitfalls: [
      "Dùng `FOR UPDATE` bên ngoài transaction (autocommit): lock nhả ngay sau câu lệnh, không bảo vệ gì. Luôn đặt trong `BEGIN ... COMMIT`.",
      "Giữ lock lâu vì gọi API ngoài trong transaction, các request khác xếp hàng và timeout. Giữ vùng khoá càng ngắn càng tốt.",
      "Dùng advisory lock mức session qua PgBouncer transaction mode, lock có thể bị giữ trên kết nối đã trả cho client khác. Dùng loại `xact`.",
      "Hàng đợi không có cách thu hồi: mỗi lần deploy lại có vài job đứng mãi ở `running`. Dấu hiệu: `SELECT count(*) FROM jobs WHERE status = 'running' AND locked_at < now() - interval '1 hour'` khác 0."
    ],
    quiz: [
      {
        q: "4 worker cùng lấy job bằng `SELECT ... FOR UPDATE LIMIT 1` nhưng tổng tốc độ chỉ bằng một worker. Vì sao, và sửa thế nào?",
        options: [
          "Bảng jobs bị khoá cả bảng; cần chia bảng cho từng worker",
          "Thiếu index nên worker chạy chậm; thêm index trên `status`",
          "Cả bốn chờ cùng một dòng; thêm `SKIP LOCKED` để lấy dòng kế",
          "Job bị xử lý trùng bốn lần; thêm UNIQUE trên cột `payload`"
        ],
        answer: 2,
        explain: "FOR UPDATE thường làm worker sau đứng chờ đúng dòng mà worker trước đang giữ. SKIP LOCKED bỏ qua dòng đang bị khoá nên mỗi worker cầm job khác nhau. Khoá này chỉ ở mức dòng, không khoá bảng."
      },
      {
        q: "Ứng dụng đi qua PgBouncer transaction mode. Dùng `pg_advisory_lock` (mức session) để chống chạy trùng thì gặp gì?",
        options: [
          "Khoá tự nhả ngay sau câu lệnh nên không có tác dụng gì",
          "PgBouncer từ chối lệnh với lỗi cú pháp không hợp lệ",
          "Khoá áp lên cả bảng nên các truy vấn khác bị chặn hết",
          "Khoá nằm lại trên kết nối đã giao cho client khác"
        ],
        answer: 3,
        explain: "Khoá mức session sống theo kết nối thật, mà PgBouncer trao kết nối đó cho người khác ngay sau COMMIT. Bạn không còn chắc unlock đúng chỗ. `pg_advisory_xact_lock` nhả theo transaction nên không dính vấn đề này."
      },
      {
        q: "Transaction A đang giữ `FOR UPDATE` trên ví id=1. Trang “Số dư” của người dùng chạy `SELECT * FROM wallets WHERE id = 1`. Người dùng thấy gì?",
        options: [
          "Trang treo cho tới khi A commit",
          "Số dư đã commit gần nhất, hiện ngay",
          "Lỗi `deadlock detected` sau 1 giây",
          "Số dư A vừa sửa, dù A chưa commit"
        ],
        answer: 1,
        explain: "Nhờ MVCC, đọc thường không bị row lock chặn và chỉ thấy dữ liệu đã commit. Nếu B cũng dùng FOR UPDATE thì B mới phải chờ."
      }
    ]
  },

  "p04.m2.t3": {
    videos: [
      { id: "wEsPL50Uiyo", title: "This is why understanding database concurrency control is important", channel: "Web Dev Cody", lang: "en", minutes: 9, embed: true }
    ],
    sections: [
      {
        h: "Bài toán: sản phẩm cuối cùng",
        p: [
          "Flash sale còn 1 chiếc điện thoại, 500 người bấm mua trong cùng một giây. Nếu mỗi request đọc `stock = 1`, thấy còn hàng rồi tạo đơn, bạn sẽ bán 500 chiếc không có thật. Có hai trường phái giải quyết: bi quan (pessimistic) và lạc quan (optimistic).",
          "Đo thật trên PostgreSQL, tồn kho 10, 100 người mua cùng lúc qua 10 kết nối: `SELECT` rồi `UPDATE` bán ra 41 cái; bọc thêm `BEGIN ... COMMIT` còn tệ hơn, bán 96 cái. Ba cách ở dưới đều bán đúng 10. Con số lần sau có thể khác, nhưng bản sai không bao giờ ra 10 một cách ổn định."
        ]
      },
      {
        h: "Pessimistic locking: khoá trước, làm sau",
        p: [
          "Giả định xung đột sẽ xảy ra, nên khoá dòng ngay khi đọc bằng `SELECT ... FOR UPDATE`. Các request khác phải xếp hàng. Ưu điểm: đơn giản, chắc chắn đúng. Nhược điểm: giảm throughput khi tranh chấp cao, giữ kết nối lâu, có nguy cơ deadlock khi khoá nhiều dòng.",
          "Với trường hợp chỉ trừ tồn kho, cách gọn nhất là một `UPDATE` có điều kiện: DB tự khoá dòng và kiểm tra nguyên tử. 0 dòng bị ảnh hưởng nghĩa là hết hàng. Việc trừ kho và tạo đơn phải nằm trong cùng transaction, nếu không sẽ có lúc trừ kho mà không có đơn."
        ],
        code: {
          lang: "typescript",
          file: "buy.ts",
          src: `export class OutOfStockError extends Error {}

export async function buy(pool: Pool, customerId: string, productId: string, qty: number) {
  return withTransaction(pool, async (c) => {
    // Khoá và kiểm tra trong một câu
    const p = await c.query(
      'UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING price',
      [qty, productId]);
    if (p.rowCount === 0) throw new OutOfStockError(); // ra ngoài thành 409, transaction rollback

    const o = await c.query(
      "INSERT INTO orders (customer_id, status, total) VALUES ($1, 'pending', $2::numeric * $3) RETURNING id",
      [customerId, p.rows[0].price, qty]);
    await c.query(
      'INSERT INTO order_items (order_id, product_id, qty, price) VALUES ($1, $2, $3, $4)',
      [o.rows[0].id, productId, qty, p.rows[0].price]);
    return o.rows[0].id;
  });
}`
        }
      },
      {
        h: "Khi cần đọc nhiều thứ trước khi quyết định",
        p: [
          "Nếu quyết định phụ thuộc nhiều điều kiện (hạn mức mỗi khách, khuyến mãi), không gói được vào một câu `UPDATE`, thì khoá dòng khi đọc. `FOR NO KEY UPDATE` đủ dùng và không chặn người khác chèn dòng con."
        ],
        code: {
          lang: "sql",
          file: "pessimistic.sql",
          src: `BEGIN;
SELECT stock, price FROM products WHERE id = 7 FOR NO KEY UPDATE;
-- ứng dụng kiểm tra stock >= số lượng, hạn mức của khách...
UPDATE products SET stock = stock - 1 WHERE id = 7;
WITH o AS (
  INSERT INTO orders (customer_id, total) VALUES (2, 17990000) RETURNING id
)
INSERT INTO order_items (order_id, product_id, qty, price)
SELECT o.id, 7, 1, 17990000 FROM o;
COMMIT;

-- Người tiếp theo dùng UPDATE có điều kiện: 0 dòng, hết hàng
UPDATE products SET stock = stock - 1 WHERE id = 7 AND stock >= 1 RETURNING stock;`
        }
      },
      {
        h: "Optimistic locking: kiểm tra khi ghi",
        p: [
          "Giả định xung đột hiếm, nên không khoá khi đọc. Mỗi dòng có cột `version`. Khi ghi, bạn kèm điều kiện `WHERE version = <giá trị đã đọc>` và tăng version. Nếu có người khác đã sửa trước, câu UPDATE ảnh hưởng 0 dòng, ứng dụng biết có xung đột và thông báo hoặc thử lại.",
          "Optimistic locking rất hợp với chỉnh sửa có thời gian suy nghĩ dài: hai admin cùng mở form sửa sản phẩm, người lưu sau nhận thông báo \"dữ liệu đã thay đổi, vui lòng tải lại\" thay vì ghi đè im lặng. Trong API REST, cơ chế tương tự là header `ETag` + `If-Match`, trả 412 Precondition Failed khi không khớp.",
          "Task API dùng đúng cách này: bảng `tasks` có cột `version`, client gửi kèm version đang thấy khi PATCH, lệch thì nhận 409 `version-conflict`. Lưu ý chỗ dễ hở: so version trong service rồi mới `UPDATE ... WHERE id = $1` vẫn là đọc rồi ghi. Hai request cùng cầm version 3 đều qua được bước so. Điều kiện version phải nằm trong chính câu `UPDATE`."
        ],
        code: {
          lang: "typescript",
          file: "optimistic.ts",
          src: `// Cần cột: ALTER TABLE products ADD COLUMN version int NOT NULL DEFAULT 1;
export async function updateProduct(pool: Pool, id: string, version: number, data: { name: string; price: string }) {
  const { rows } = await pool.query(
    \`UPDATE products SET name = $1, price = $2, version = version + 1
     WHERE id = $3 AND version = $4
     RETURNING version\`,
    [data.name, data.price, id, version]);
  if (rows.length === 0) throw new VersionConflictError(); // 409: ai đó đã sửa trước, hoặc id không tồn tại
  return rows[0].version;
}`
        }
      },
      {
        h: "Chọn cách nào?",
        p: [
          "Dù chọn cách nào, ràng buộc `CHECK (stock >= 0)` vẫn là lưới an toàn cuối cùng."
        ],
        list: [
          "Tranh chấp thấp, thời gian giữa đọc và ghi dài (form chỉnh sửa): optimistic.",
          "Tranh chấp cao trên một dòng nóng, thao tác ngắn (trừ tồn kho): UPDATE nguyên tử có điều kiện, hoặc pessimistic lock.",
          "Tranh chấp cực cao (flash sale hàng chục nghìn request/giây): cân nhắc giữ tồn kho trong Redis với lệnh nguyên tử hoặc xếp hàng request, rồi ghi DB bất đồng bộ."
        ]
      }
    ],
    summary: [
      "Pessimistic: khoá khi đọc (FOR UPDATE), chắc chắn nhưng giảm throughput.",
      "Optimistic: cột version, UPDATE kèm `WHERE version = ?`, 0 dòng = xung đột.",
      "Với trừ tồn kho, UPDATE có điều kiện `stock > 0` là cách đơn giản và đúng.",
      "Optimistic hợp với form chỉnh sửa; trong HTTP dùng ETag/If-Match và 412."
    ],
    pitfalls: [
      "Dùng optimistic locking nhưng không kiểm tra số dòng bị ảnh hưởng, xung đột bị bỏ qua im lặng.",
      "Retry optimistic vô hạn khi tranh chấp cao, tạo bão request. Giới hạn số lần thử và có backoff.",
      "Tin vào kiểm tra `stock > 0` trong code mà không có ràng buộc trong DB. Thêm `CHECK (stock >= 0)`.",
      "So `version` ở code rồi `UPDATE` không kèm `AND version = ...`: kiểm thử tay luôn thấy đúng, chạy song song thì người lưu sau vẫn ghi đè."
    ],
    quiz: [
      {
        q: "Hai admin mở cùng một sản phẩm. Người lưu sau chạy `UPDATE ... WHERE id = 1 AND version = 3` và nhận 0 dòng. API nên làm gì?",
        options: [
          "Trả 200, vì câu lệnh chạy xong không báo lỗi",
          "Chạy lại y nguyên câu đó cho tới khi được 1 dòng",
          "Trả 409 và cho người dùng tải lại bản mới nhất",
          "Bỏ điều kiện version rồi ghi đè cho xong việc"
        ],
        answer: 2,
        explain: "0 dòng nghĩa là version đã đổi. Chạy lại y nguyên vẫn 0 dòng vì version 3 không quay lại nữa. Ghi đè là xoá mất thay đổi của người kia, đúng thứ mà cột version sinh ra để ngăn."
      },
      {
        q: "Trường hợp nào hợp với optimistic locking nhất?",
        options: [
          "Flash sale: hàng nghìn request trừ cùng một dòng tồn kho",
          "Bộ đếm lượt xem tăng liên tục của một bài viết nổi bật",
          "Hàng đợi có nhiều worker cùng nhận job trong một bảng",
          "Hai nhân viên thỉnh thoảng cùng sửa hồ sơ một khách"
        ],
        answer: 3,
        explain: "Xung đột hiếm và người dùng giữ form vài phút nên không thể giữ khoá. Flash sale thì đa số lượt thử sẽ hụt và phải thử lại liên tục. Bộ đếm chỉ cần `UPDATE ... + 1`, còn hàng đợi hợp với SKIP LOCKED."
      },
      {
        q: "Flash sale dùng `SELECT ... FOR UPDATE` cho một sản phẩm. Kho đúng tuyệt đối nhưng API chậm hẳn. Chuyện gì đang xảy ra?",
        options: [
          "Các request xếp hàng chờ khoá dòng và giữ hết kết nối pool",
          "PostgreSQL khoá cả bảng products nên sản phẩm khác cũng đứng",
          "Khoá nhả ngay sau SELECT nên các request phải đọc đi đọc lại",
          "Dòng bị khoá không vào được cache nên luôn phải đọc từ đĩa"
        ],
        answer: 0,
        explain: "Mỗi lúc chỉ một transaction được đụng vào dòng nóng, số còn lại chờ và mỗi người chiếm một kết nối. Khoá ở mức dòng nên sản phẩm khác không ảnh hưởng trực tiếp, và khoá giữ tới COMMIT. Rút ngắn transaction hoặc gộp thành một UPDATE có điều kiện."
      }
    ]
  },

  "p04.m2.t4": {
    videos: [
      { id: "TBmDBw1IIoY", title: "PostgreSQL Internals in Action: MVCC", channel: "Denis Magda", lang: "en", minutes: 16, embed: true },
      { id: "9PqfJmk_T7k", title: "Giải mã VACUUM trong PostgreSQL, phần lõi HIỆU NĂNG mà 80% dev không để ý | Trần Quốc Huy - Wecommit", channel: "Trần Quốc Huy - Wecommit", lang: "vi", minutes: 28, embed: true }
    ],
    sections: [
      {
        h: "MVCC: nhiều phiên bản của một dòng",
        p: [
          "Postgres dùng MVCC (Multi-Version Concurrency Control) để người đọc không chặn người ghi và ngược lại. Mỗi phiên bản dòng (tuple) có hai trường ẩn: `xmin` là ID transaction tạo ra nó, `xmax` là ID transaction đã xoá hoặc thay thế nó.",
          "`UPDATE` trong Postgres không sửa tại chỗ. Nó đánh dấu phiên bản cũ (đặt `xmax`) và ghi một phiên bản mới. Mỗi transaction có snapshot quyết định phiên bản nào là \"nhìn thấy được\" với mình. Đó là lý do transaction Repeatable Read vẫn thấy dữ liệu cũ dù người khác đã commit thay đổi."
        ],
        code: {
          lang: "sql",
          file: "mvcc.sql",
          src: `SELECT xmin, xmax, ctid, id, stock FROM products WHERE id = 4;
UPDATE products SET stock = stock - 1 WHERE id = 4;
SELECT xmin, xmax, ctid, id, stock FROM products WHERE id = 4;
-- xmin và ctid đã đổi: đây là phiên bản mới, nằm ở chỗ khác trên đĩa

-- Xem số dòng "chết" và lần autovacuum gần nhất
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 5;`
        }
      },
      {
        h: "VACUUM dọn dẹp phiên bản cũ",
        p: [
          "Phiên bản cũ trở thành dead tuple khi không còn transaction nào cần nhìn thấy nó. Dead tuple vẫn chiếm chỗ, làm bảng và index phình to (bloat). `VACUUM` đánh dấu chỗ đó để tái sử dụng; nó không trả dung lượng cho hệ điều hành (trừ phần cuối file). `VACUUM FULL` viết lại cả bảng và trả dung lượng, nhưng chặn cả đọc lẫn ghi trong lúc chạy. PostgreSQL 19 có thêm `REPACK (CONCURRENTLY)`, thu nhỏ bảng mà hầu như không chặn ai (bảng phải có khoá chính); bản cũ hơn thì dùng extension `pg_repack`.",
          "Autovacuum chạy nền tự động và bạn gần như không bao giờ nên tắt nó. VACUUM còn một nhiệm vụ sống còn: \"đóng băng\" các transaction ID cũ để tránh transaction ID wraparound, vì ID transaction là số 32 bit.",
          "Kẻ thù lớn nhất của VACUUM là transaction chạy rất lâu (hoặc phiên `idle in transaction`): chừng nào nó còn mở, mọi phiên bản mà nó có thể cần đều không được dọn.",
          "Cách nhận ra: `VACUUM (VERBOSE) orders` in `50000 are dead but not yet removable`, tức có dòng chết nhưng chưa được phép dọn. Tìm thủ phạm bằng câu dưới: phiên có `xact_start` xa nhất."
        ],
        code: {
          lang: "sql",
          file: "find_old_tx.sql",
          src: `SELECT pid, state, now() - xact_start AS tx_age, left(query, 60) AS last_query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start
LIMIT 5;

-- Phòng: tự ngắt phiên mở transaction rồi bỏ đó quá 60 giây
ALTER ROLE postgres SET idle_in_transaction_session_timeout = '60s';`
        }
      },
      {
        h: "Deadlock: phát hiện và phòng tránh",
        p: [
          "Deadlock xảy ra khi T1 giữ khoá dòng A và chờ dòng B, trong khi T2 giữ B và chờ A. Ví dụ rất thật: khách 1 đặt giỏ [tai nghe, chuột], khách 2 đặt giỏ [chuột, tai nghe], code trừ kho theo thứ tự trong giỏ. Sau `deadlock_timeout` (mặc định 1 giây), Postgres phát hiện vòng chờ và huỷ một transaction với lỗi `deadlock detected` (SQLSTATE `40P01`). Transaction còn lại tiếp tục."
        ],
        list: [
          "Khoá theo thứ tự nhất quán: sắp giỏ hàng theo `product_id` trước khi trừ kho, chuyển tiền luôn khoá ví có id nhỏ hơn trước.",
          "Giữ transaction ngắn, khoá ít dòng nhất có thể.",
          "Đặt `lock_timeout` để không chờ lock vô hạn.",
          "Coi `40P01` như lỗi có thể retry: bắt lỗi và chạy lại cả transaction."
        ],
        code: {
          lang: "sql",
          file: "deadlock_safe.sql",
          src: `-- Trừ kho cho giỏ có hai món: luôn khoá theo id tăng dần
BEGIN;
SET LOCAL lock_timeout = '3s';
SELECT id, stock FROM products WHERE id IN (4, 1) ORDER BY id FOR NO KEY UPDATE;
UPDATE products SET stock = stock - 1 WHERE id = 1 AND stock >= 1;
UPDATE products SET stock = stock - 1 WHERE id = 4 AND stock >= 1;
COMMIT;`
        }
      }
    ],
    summary: [
      "MVCC: UPDATE tạo phiên bản dòng mới; snapshot quyết định transaction thấy phiên bản nào.",
      "Dead tuple gây bloat; VACUUM (autovacuum) dọn và chống transaction ID wraparound.",
      "Transaction chạy lâu hoặc idle in transaction ngăn VACUUM dọn dẹp.",
      "Postgres tự phát hiện deadlock và huỷ một transaction (40P01); phòng tránh bằng khoá theo thứ tự nhất quán."
    ],
    pitfalls: [
      "Tắt autovacuum vì \"tốn tài nguyên\", bảng phình to rồi hệ thống chậm dần, thậm chí đối mặt wraparound. Hãy tinh chỉnh thay vì tắt.",
      "Để kết nối `idle in transaction` hàng giờ do code quên commit. Đặt `idle_in_transaction_session_timeout` và giám sát `pg_stat_activity`.",
      "Trừ kho theo đúng thứ tự khách bỏ vào giỏ: hai giỏ ngược thứ tự gây deadlock. Triệu chứng là vài request mỗi giờ mất đúng khoảng 1 giây rồi lỗi `40P01`. Sắp theo id trước khi khoá."
    ],
    quiz: [
      {
        q: "Bảng `products` chỉ có 1.000 dòng, nhưng bị `UPDATE stock` 2 triệu lần mỗi ngày và file trên đĩa phình tới 3 GB. Vì sao?",
        options: [
          "PostgreSQL giữ lại lịch sử 7 ngày của mọi dòng",
          "Mỗi UPDATE ghi một phiên bản mới, bản cũ thành rác",
          "Mỗi UPDATE viết lại cả bảng sang một file mới",
          "Index được nhân bản sau mỗi lần dòng thay đổi"
        ],
        answer: 1,
        explain: "MVCC đặt xmax cho phiên bản cũ và ghi phiên bản mới. VACUUM dọn rác để dùng lại chỗ. Bảng phình là do dọn không kịp, hoặc có transaction cũ không cho dọn. Không có lịch sử nào được giữ theo ngày."
      },
      {
        q: "`VACUUM (VERBOSE)` báo `50000 are dead but not yet removable`. Tìm nguyên nhân ở đâu?",
        options: [
          "`pg_indexes`, xem bảng có quá nhiều index",
          "`pg_settings`, xem `work_mem` có đủ lớn",
          "`pg_stat_activity`, xem transaction mở lâu nhất",
          "`pg_stat_statements`, xem truy vấn chậm nhất"
        ],
        answer: 2,
        explain: "Dòng chết chỉ dọn được khi không transaction nào còn có thể nhìn thấy nó. Một phiên `idle in transaction` từ sáng giữ mốc đó lại cho cả database. Số index và work_mem chỉ làm VACUUM chạy lâu hơn."
      },
      {
        q: "Đặt hàng nhiều món thỉnh thoảng lỗi `40P01`. Cách sửa tận gốc là gì?",
        options: [
          "Tăng `deadlock_timeout` lên 1 phút để các bên kịp xong",
          "Bỏ khoá dòng, đọc tồn kho bằng SELECT thường cho nhẹ",
          "Chạy autovacuum dày hơn vào khung giờ có nhiều đơn",
          "Sắp các món theo `product_id` trước khi trừ kho"
        ],
        answer: 3,
        explain: "Deadlock cần một vòng chờ; mọi người cùng khoá theo một thứ tự thì không tạo được vòng. Tăng timeout chỉ làm phát hiện chậm hơn. Bỏ khoá thì bán vượt kho. Vẫn nên coi 40P01 là lỗi chạy lại được."
      }
    ]
  },

  "p04.m3.t0": {
    videos: [
      { id: "x1fCJ7sUXCM", title: "Raw SQL, SQL Query Builder, or ORM?", channel: "ArjanCodes", lang: "en", minutes: 16, embed: true }
    ],
    sections: [
      {
        h: "ORM và query builder khác nhau thế nào?",
        p: [
          "ORM (Object-Relational Mapper) ánh xạ bảng thành model/entity và cho bạn thao tác bằng object: `prisma.user.findMany({ include: { posts: true } })`. Query builder thì gần SQL hơn: bạn ghép câu truy vấn bằng hàm có kiểu, còn cấu trúc vẫn là SELECT/JOIN/WHERE.",
          "Cả hai đều giúp chống SQL injection (tham số hoá tự động), tăng năng suất và cho type-safety trong TypeScript. Đổi lại, chúng che giấu SQL thật, dễ sinh truy vấn kém hiệu quả nếu bạn không xem log."
        ],
        list: [
          "Prisma: schema riêng (`schema.prisma`), sinh client có kiểu rất tốt, migration tích hợp. API cao cấp, dễ học; truy vấn phức tạp đôi khi phải dùng raw SQL.",
          "Drizzle: định nghĩa schema bằng TypeScript, API sát SQL, nhẹ, type-safe. Hợp với người đã quen SQL.",
          "TypeORM: kiểu Active Record/Data Mapper với decorator, phổ biến trong hệ NestJS lâu năm.",
          "Knex: query builder thuần JavaScript, không có model; type-safety hạn chế hơn các lựa chọn trên."
        ]
      },
      {
        h: "Cùng một truy vấn, ba cách viết",
        p: [
          "Ví dụ lấy 10 đơn đã thanh toán gần nhất của một user. Chú ý rằng cả ba cách đều gửi tham số riêng, không nối chuỗi."
        ],
        code: {
          lang: "typescript",
          file: "queries.ts",
          src: `// Prisma
const a = await prisma.order.findMany({
  where: { userId, status: 'paid' },
  orderBy: { createdAt: 'desc' },
  take: 10,
  select: { id: true, totalAmount: true, createdAt: true },
});

// Drizzle
import { and, desc, eq } from 'drizzle-orm';
const b = await db
  .select({ id: orders.id, totalAmount: orders.totalAmount, createdAt: orders.createdAt })
  .from(orders)
  .where(and(eq(orders.userId, userId), eq(orders.status, 'paid')))
  .orderBy(desc(orders.createdAt))
  .limit(10);

// Raw SQL an toàn trong Prisma: tagged template tự tham số hoá
const c = await prisma.$queryRaw\`
  SELECT id, total_amount, created_at
  FROM orders
  WHERE user_id = \${userId} AND status = 'paid'
  ORDER BY created_at DESC
  LIMIT 10\`;`
        }
      },
      {
        h: "Khi nào nên viết raw SQL?",
        p: [
          "ORM tốt cho 80–90% truy vấn CRUD. Hãy chuyển sang raw SQL (hoặc `sql` template của Drizzle) khi gặp: window function và CTE đệ quy, báo cáo tổng hợp phức tạp, `INSERT ... ON CONFLICT` với logic đặc biệt, cập nhật hàng loạt dựa trên JOIN, hoặc khi EXPLAIN cho thấy truy vấn ORM sinh ra kém hiệu quả.",
          "Khi viết raw SQL, luôn dùng API có tham số hoá (`$queryRaw` dạng tagged template, `sql` của Drizzle, `$1` của `pg`). Tránh các hàm \"unsafe\" như `$queryRawUnsafe` với chuỗi ghép từ input người dùng. Gói raw SQL vào repository có kiểu trả về rõ ràng và test tích hợp với Postgres thật."
        ]
      }
    ],
    summary: [
      "ORM thao tác qua model; query builder ghép truy vấn gần SQL; cả hai đều tham số hoá.",
      "Prisma mạnh về DX và type; Drizzle sát SQL và nhẹ; TypeORM phổ biến với decorator; Knex là builder thuần.",
      "Dùng raw SQL cho truy vấn phức tạp hoặc khi ORM sinh SQL kém hiệu quả.",
      "Raw SQL phải qua API tham số hoá, không ghép chuỗi."
    ],
    pitfalls: [
      "Dùng `$queryRawUnsafe` hoặc `sql.raw` với chuỗi ghép từ input, mở cửa cho SQL injection. Chỉ dùng tagged template có tham số.",
      "Chỉ biết ORM mà không đọc SQL sinh ra, không phát hiện N+1 hay truy vấn thiếu index. Bật log truy vấn ở dev.",
      "Đổi ORM giữa dự án vì \"trend\": chi phí migrate lớn, lợi ích nhỏ. Chọn một công cụ và dùng tốt."
    ],
    quiz: [
      {
        q: "Cách nào an toàn để chạy raw SQL với tham số từ người dùng trong Prisma?",
        options: [
          "$queryRaw dạng tagged template với biến nội suy",
          "$queryRawUnsafe với chuỗi nối bằng dấu +",
          "Tự escape dấu nháy đơn bằng replace",
          "Không có cách an toàn"
        ],
        answer: 0,
        explain: "$queryRaw dạng tagged template biến mỗi biến thành tham số riêng gửi tới DB. Tự escape rất dễ sót; ghép chuỗi với Unsafe là SQL injection."
      },
      {
        q: "Điểm khác biệt đặc trưng của Drizzle so với Prisma?",
        options: [
          "Drizzle chỉ hỗ trợ SQLite, không hỗ trợ PostgreSQL",
          "Drizzle khai báo schema bằng TypeScript, API sát SQL",
          "Drizzle trả kết quả kiểu any, không có type-safety",
          "Drizzle bắt buộc viết file schema.prisma riêng"
        ],
        answer: 1,
        explain: "Drizzle khai báo bảng bằng code TypeScript và cung cấp API kiểu select().from().where() gần SQL, có type-safety. Prisma dùng file schema.prisma riêng và API mức cao hơn."
      },
      {
        q: "Tình huống nào hợp lý nhất để viết raw SQL thay vì dùng ORM?",
        options: [
          "Lấy một user theo id",
          "Tạo một bản ghi mới",
          "Báo cáo doanh thu dùng window function và CTE",
          "Xoá một bản ghi theo id"
        ],
        answer: 2,
        explain: "Window function và CTE thường không được ORM hỗ trợ tốt; SQL tay rõ ràng hơn. CRUD đơn giản nên để ORM làm."
      }
    ]
  },

  "p04.m3.t1": {
    videos: [
      { id: "mMsZPZKNc4g", title: "Database Migrations Explained", channel: "Software Developer Diaries", lang: "en", minutes: 27, embed: true }
    ],
    sections: [
      {
        h: "Migration là lịch sử của schema",
        p: [
          "Migration là các file mô tả thay đổi schema theo thứ tự: tạo bảng, thêm cột, thêm index. Mỗi file có phiên bản (thường là timestamp) và được commit vào git cùng với code dùng nó. Nhờ vậy mọi môi trường (máy dev, CI, staging, production) đều dựng lại được schema giống hệt nhau.",
          "Công cụ migration lưu các migration đã chạy vào một bảng riêng trong DB (Prisma dùng `_prisma_migrations`). Lần chạy tiếp theo, nó chỉ áp dụng những file chưa có trong bảng. Không bao giờ sửa schema production bằng tay qua GUI."
        ]
      },
      {
        h: "Quy trình làm việc",
        p: [
          "Ví dụ pipeline dưới đây tách bước migrate thành job riêng; bước deploy chỉ chạy khi migration thành công."
        ],
        list: [
          "Dev: sửa schema, sinh migration (`prisma migrate dev --name add_orders_status` hoặc `drizzle-kit generate`), đọc lại file SQL sinh ra, commit.",
          "Code review: xem migration như code. Có khoá bảng lớn không? Có xoá dữ liệu không? Có cần `CONCURRENTLY` không?",
          "CI: dựng DB trống, chạy toàn bộ migration từ đầu và chạy test.",
          "CD: chạy migration tự động trước khi (hoặc trong lúc) deploy phiên bản mới, bằng lệnh chỉ áp dụng như `prisma migrate deploy` hoặc `drizzle-kit migrate`. Chạy một lần duy nhất, ví dụ trong một Job riêng, không phải mỗi pod tự chạy."
        ],
        code: {
          lang: "yaml",
          file: ".github/workflows/deploy.yml",
          src: `jobs:
  migrate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - uses: actions/setup-node@820762786026740c76f36085b0efc47a31fe5020 # v7.0.0
        with:
          node-version: 24
      - run: npm ci
      - run: npx prisma migrate deploy
        env:
          DATABASE_URL: \${{ secrets.DATABASE_URL }}
  deploy:
    needs: migrate
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploy ứng dụng sau khi migration thành công"`
        }
      },
      {
        h: "Không sửa migration đã chạy",
        p: [
          "Khi một migration đã chạy ở môi trường dùng chung (staging, production), nó trở thành lịch sử bất biến. Sửa nội dung file đó sẽ khiến các môi trường lệch nhau: nơi đã chạy bản cũ sẽ không chạy lại, nơi mới dựng sẽ chạy bản mới. Prisma còn so checksum và báo lỗi khi file đã áp dụng bị thay đổi.",
          "Muốn sửa sai, hãy tạo migration mới để điều chỉnh. Migration `down` (rollback) nghe hấp dẫn, nhưng trên production việc quay lui thường bằng một migration \"tiến\" mới, vì down có thể làm mất dữ liệu đã ghi vào cột mới."
        ]
      }
    ],
    summary: [
      "Migration là các file thay đổi schema có phiên bản, nằm trong git cùng code.",
      "Công cụ ghi lại migration đã chạy vào một bảng trong DB và chỉ áp dụng file mới.",
      "CD chạy migration một lần bằng lệnh deploy, không để mỗi instance tự chạy.",
      "Không sửa migration đã chạy ở môi trường chung; tạo migration mới để sửa."
    ],
    pitfalls: [
      "Dùng `prisma migrate dev` hoặc `db push` trên production: có thể reset hoặc đồng bộ schema ngoài lịch sử migration. Production chỉ dùng `migrate deploy`.",
      "Mỗi pod chạy migration khi khởi động, nhiều pod chạy đồng thời gây tranh chấp. Chạy trong một Job riêng hoặc dùng cơ chế lock của công cụ.",
      "Commit migration mà không đọc SQL sinh ra, không nhận ra ORM định xoá rồi tạo lại cột (mất dữ liệu) khi bạn chỉ đổi tên."
    ],
    quiz: [
      {
        q: "Migration đã chạy trên production có một lỗi nhỏ. Bạn nên làm gì?",
        options: [
          "Sửa trực tiếp file migration cũ",
          "Sửa DB bằng tay qua GUI",
          "Xoá bảng lịch sử migration",
          "Tạo một migration mới để điều chỉnh"
        ],
        answer: 3,
        explain: "Migration đã áp dụng là lịch sử bất biến; sửa file gây lệch môi trường và lỗi checksum. Sửa tay qua GUI làm schema lệch khỏi git."
      },
      {
        q: "Lệnh nào phù hợp để chạy migration trong pipeline CD với Prisma?",
        options: ["prisma migrate deploy", "prisma db push", "prisma migrate dev", "prisma migrate reset"],
        answer: 0,
        explain: "migrate deploy chỉ áp dụng các migration chưa chạy, không sinh migration mới và không reset. migrate dev và reset dành cho môi trường phát triển; db push bỏ qua lịch sử migration."
      },
      {
        q: "Vì sao migration nên nằm trong git cùng với code?",
        options: [
          "Để file migration được nén nhỏ hơn",
          "Để mọi môi trường dựng lại cùng schema và được review",
          "Vì Postgres đọc migration trực tiếp từ git",
          "Để có thể dùng git thay cho backup database"
        ],
        answer: 1,
        explain: "Git giữ lịch sử có thứ tự, giúp tái lập schema và review. Postgres không đọc git; migration cũng không thay thế backup."
      }
    ]
  },

  "p04.m3.t2": {
    sections: [
      {
        h: "Vì sao migration gây downtime?",
        p: [
          "Khi deploy kiểu rolling, trong vài phút cả phiên bản code cũ và mới cùng chạy trên cùng một database. Nếu migration xoá hoặc đổi tên cột mà code cũ còn dùng, code cũ lập tức lỗi. Ngược lại, code mới cần cột chưa tồn tại cũng lỗi.",
          "Nguồn downtime thứ hai là khoá. Nhiều lệnh `ALTER TABLE` cần khoá `ACCESS EXCLUSIVE`, chặn cả đọc lẫn ghi. Tệ hơn, nếu lệnh ALTER phải chờ một transaction dài, nó xếp hàng và mọi truy vấn đến sau cũng bị chặn sau nó. Hãy luôn đặt `lock_timeout` cho migration."
        ]
      },
      {
        h: "Mô hình expand → migrate → contract",
        p: [
          "Chia thay đổi phá vỡ thành nhiều bước tương thích ngược, mỗi bước là một lần deploy an toàn. Ví dụ đổi `users.name` thành hai cột `first_name`, `last_name`:"
        ],
        list: [
          "Expand: thêm cột mới dạng nullable. Code mới ghi vào cả cột cũ và cột mới (dual write), vẫn đọc cột cũ.",
          "Migrate: backfill dữ liệu cũ theo từng lô nhỏ để không khoá lâu và không tạo transaction khổng lồ.",
          "Chuyển đọc: code đọc từ cột mới. Khi dữ liệu đầy đủ, thêm ràng buộc NOT NULL theo cách an toàn.",
          "Contract: ngừng ghi cột cũ, deploy, rồi mới xoá cột cũ ở migration sau."
        ],
        code: {
          lang: "sql",
          file: "expand_contract.sql",
          src: `-- Bước 1: expand (nhanh, chỉ đổi metadata)
SET lock_timeout = '5s';
ALTER TABLE users ADD COLUMN first_name text;
ALTER TABLE users ADD COLUMN last_name text;

-- Bước 2: backfill theo lô, chạy lặp đến khi 0 dòng
UPDATE users
SET first_name = split_part(name, ' ', 1),
    last_name  = substr(name, length(split_part(name, ' ', 1)) + 2)
WHERE id IN (
  SELECT id FROM users WHERE first_name IS NULL LIMIT 5000
);

-- Bước 3: NOT NULL an toàn: CHECK NOT VALID không quét bảng,
-- VALIDATE quét nhưng không chặn ghi
ALTER TABLE users ADD CONSTRAINT users_first_name_nn CHECK (first_name IS NOT NULL) NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT users_first_name_nn;
ALTER TABLE users ALTER COLUMN first_name SET NOT NULL; -- dùng CHECK đã hợp lệ, bỏ qua quét
ALTER TABLE users DROP CONSTRAINT users_first_name_nn;

-- PostgreSQL 18 có cách gọn hơn: NOT NULL cũng khai báo được NOT VALID
-- ALTER TABLE users ADD CONSTRAINT users_first_name_nn NOT NULL first_name NOT VALID;
-- ALTER TABLE users VALIDATE CONSTRAINT users_first_name_nn;

-- Bước 4: contract (ở lần deploy sau, khi không còn code nào dùng name)
ALTER TABLE users DROP COLUMN name;`
        }
      },
      {
        h: "Danh sách thao tác an toàn và nguy hiểm",
        p: [
          "Công cụ như `squawk` có thể lint file migration SQL để cảnh báo các thao tác nguy hiểm trước khi merge."
        ],
        list: [
          "An toàn: thêm cột nullable; thêm cột có DEFAULT hằng số (từ PostgreSQL 11 chỉ đổi metadata); `CREATE INDEX CONCURRENTLY`; thêm FK/CHECK (và NOT NULL từ PostgreSQL 18) với `NOT VALID` rồi `VALIDATE`.",
          "Nguy hiểm: đổi kiểu cột (thường viết lại cả bảng); `SET NOT NULL` trực tiếp trên bảng lớn (quét toàn bảng dưới khoá); đổi tên hoặc xoá cột mà code cũ còn dùng; `CREATE INDEX` thường trên bảng lớn."
        ]
      }
    ],
    summary: [
      "Rolling deploy nghĩa là code cũ và mới cùng chạy; migration phải tương thích với cả hai.",
      "Expand → migrate (backfill theo lô) → contract, mỗi bước là một lần deploy.",
      "Luôn đặt lock_timeout cho migration để không chặn dây chuyền các truy vấn.",
      "Thêm NOT NULL/FK trên bảng lớn bằng NOT VALID rồi VALIDATE; tạo index bằng CONCURRENTLY."
    ],
    pitfalls: [
      "Đổi tên cột trong một migration duy nhất rồi deploy: pod cũ đang chạy lỗi ngay. Thêm cột mới, dual write, rồi mới xoá cột cũ.",
      "Backfill cả 50 triệu dòng trong một UPDATE: transaction khổng lồ, bloat, replica trễ. Chia lô nhỏ và nghỉ giữa các lô.",
      "Xoá cột ngay trong cùng lần deploy ngừng dùng nó: nếu cần rollback code, phiên bản cũ không còn cột để đọc."
    ],
    quiz: [
      {
        q: "Vì sao không nên đổi tên cột trực tiếp khi deploy kiểu rolling?",
        options: [
          "Vì Postgres không hỗ trợ lệnh RENAME COLUMN",
          "Vì RENAME COLUMN xoá dữ liệu rồi tạo cột mới",
          "Vì code cũ vẫn chạy song song và dùng tên cũ",
          "Vì RENAME COLUMN buộc phải restart database"
        ],
        answer: 2,
        explain: "RENAME COLUMN nhanh và giữ dữ liệu, nhưng code cũ còn chạy song song sẽ tham chiếu tên cũ. Expand/contract giữ cả hai tên tồn tại trong giai đoạn chuyển tiếp."
      },
      {
        q: "Thứ tự đúng của mô hình expand/contract là gì?",
        options: [
          "Xoá cột cũ → thêm cột mới → backfill",
          "Thêm cột mới và xoá cột cũ trong cùng migration",
          "Backfill → xoá cột cũ → thêm cột mới",
          "Thêm cột mới → backfill và chuyển code sang cột mới → xoá cột cũ"
        ],
        answer: 3,
        explain: "Mở rộng trước, di chuyển dữ liệu và code, cuối cùng mới thu hẹp. Mọi thứ tự khác đều có lúc code đang chạy không tìm thấy dữ liệu nó cần."
      },
      {
        q: "Tác dụng của `lock_timeout` trong migration là gì?",
        options: [
          "Cho DDL thất bại sớm nếu chờ khoá quá lâu",
          "Giới hạn tổng thời gian chạy của migration",
          "Tự động retry migration khi gặp lỗi khoá",
          "Cho ALTER TABLE chạy mà không cần lấy khoá"
        ],
        answer: 0,
        explain: "Lệnh ALTER chờ khoá sẽ chặn các truy vấn đến sau nó. lock_timeout chỉ giới hạn thời gian CHỜ khoá (giới hạn thời gian chạy là statement_timeout), làm lệnh thất bại sớm để bạn thử lại lúc ít tải thay vì gây nghẽn toàn hệ thống. Nó không tự retry và không bỏ được khoá."
      }
    ]
  },

  "p04.m3.t3": {
    sections: [
      {
        h: "Seed khác gì dữ liệu test?",
        p: [
          "Seed là dữ liệu nền cần có để ứng dụng chạy được: danh sách role, quyền, tỉnh/thành, tài khoản admin mẫu ở dev. Dữ liệu test là dữ liệu tạo ra cho từng bài test, thường ngẫu nhiên và bị xoá sau test.",
          "Tách bạch hai loại giúp bạn tránh tình trạng test phụ thuộc vào một bản ghi \"ai đó đã seed tay\" và vỡ khi môi trường thay đổi."
        ]
      },
      {
        h: "Seed phải idempotent",
        p: [
          "Idempotent nghĩa là chạy một lần hay mười lần đều ra cùng kết quả. Seed được chạy lại mỗi lần dựng môi trường, sau mỗi migration trên staging, hoặc do ai đó chạy nhầm. Nếu seed dùng INSERT thuần, lần chạy thứ hai sẽ lỗi trùng khoá hoặc nhân đôi dữ liệu.",
          "Cách làm: dựa trên một khoá tự nhiên (mã role, email, mã tỉnh) và dùng `INSERT ... ON CONFLICT` hoặc `upsert` của ORM. Tuyệt đối không để seed dữ liệu giả chạy trên production; hãy kiểm tra biến môi trường trước khi chạy."
        ],
        code: {
          lang: "typescript",
          file: "prisma/seed.ts",
          src: `// prisma: PrismaClient dùng chung của dự án (khởi tạo trong src/db.ts)
import { prisma } from '../src/db';

const ROLES = [
  { code: 'admin', name: 'Quản trị viên' },
  { code: 'editor', name: 'Biên tập viên' },
  { code: 'member', name: 'Thành viên' },
];

async function main() {
  for (const role of ROLES) {
    await prisma.role.upsert({
      where: { code: role.code },   // code là cột UNIQUE
      update: { name: role.name },
      create: role,
    });
  }

  if (process.env.APP_ENV !== 'production') {
    await prisma.user.upsert({
      where: { email: 'admin@devpath.local' },
      update: {},
      create: { email: 'admin@devpath.local', roleCode: 'admin' },
    });
  }
}

main().finally(() => prisma.$disconnect());`
        }
      },
      {
        h: "Factory cho dữ liệu test",
        p: [
          "Factory là hàm tạo bản ghi với giá trị mặc định hợp lệ, cho phép ghi đè đúng trường mà bài test quan tâm. Test đọc rõ ý hơn: `createOrder({ status: 'paid' })` thay vì 20 dòng khai báo đầy đủ.",
          "Dùng `@faker-js/faker` để sinh dữ liệu giống thật. Đặt `faker.seed(...)` để kết quả có thể lặp lại khi debug test lỗi. Với test tích hợp, mỗi test nên tự tạo dữ liệu của mình và dọn dẹp (bằng transaction rollback hoặc TRUNCATE) để các test không ảnh hưởng nhau."
        ],
        code: {
          lang: "typescript",
          file: "test/factories.ts",
          src: `import { faker } from '@faker-js/faker';
import { prisma } from '../src/db';

type NewUser = { email: string; fullName: string; status?: 'active' | 'banned' };

faker.seed(2026);

export function buildUser(overrides: Partial<NewUser> = {}): NewUser {
  return {
    email: faker.internet.email().toLowerCase(),
    fullName: faker.person.fullName(),
    ...overrides,
  };
}

export async function createUser(overrides: Partial<NewUser> = {}) {
  return prisma.user.create({ data: buildUser(overrides) });
}

// Trong test
// const banned = await createUser({ status: 'banned' });`
        }
      }
    ],
    summary: [
      "Seed là dữ liệu nền (role, danh mục); dữ liệu test do từng test tự tạo.",
      "Seed phải idempotent: upsert theo khoá tự nhiên hoặc INSERT ... ON CONFLICT.",
      "Không chạy seed dữ liệu giả trên production; kiểm tra môi trường trước.",
      "Factory + faker (có seed cố định) giúp test ngắn gọn và tái lập được."
    ],
    pitfalls: [
      "Seed bằng INSERT thuần, chạy lần hai bị lỗi trùng khoá hoặc nhân đôi dữ liệu. Dùng upsert.",
      "Test phụ thuộc vào user id=1 có sẵn trong DB dev, CI dựng DB mới thì test vỡ. Mỗi test tự tạo dữ liệu.",
      "Seed tài khoản admin với mật khẩu mặc định lên production. Tạo admin production bằng quy trình riêng, có mật khẩu mạnh."
    ],
    quiz: [
      {
        q: "Seed idempotent nghĩa là gì?",
        options: [
          "Seed chỉ chạy được một lần",
          "Chạy nhiều lần vẫn cho cùng kết quả, không lỗi và không nhân đôi dữ liệu",
          "Seed chạy nhanh",
          "Seed tự xoá dữ liệu cũ"
        ],
        answer: 1,
        explain: "Idempotent là tính chất lặp lại không đổi kết quả. Seed không cần xoá dữ liệu cũ, chỉ cần upsert theo khoá tự nhiên."
      },
      {
        q: "Vì sao nên gọi `faker.seed(...)` trong test?",
        options: [
          "Để faker sinh dữ liệu tiếng Việt",
          "Để faker ghi dữ liệu vào DB",
          "Để dữ liệu ngẫu nhiên có thể lặp lại giống hệt giữa các lần chạy, dễ debug",
          "Để tăng tốc test"
        ],
        answer: 2,
        explain: "Seed cố định bộ sinh số ngẫu nhiên, nên cùng chuỗi lời gọi sẽ ra cùng dữ liệu. Nó không liên quan đến ngôn ngữ hay tốc độ."
      },
      {
        q: "Dữ liệu nào phù hợp làm seed?",
        options: [
          "Đơn hàng giả cho một bài test cụ thể",
          "Log truy cập",
          "Dữ liệu khách hàng thật copy từ production",
          "Danh sách role và quyền mà ứng dụng cần để hoạt động"
        ],
        answer: 3,
        explain: "Role/quyền là dữ liệu nền, cần có ở mọi môi trường. Dữ liệu cho test cụ thể nên tạo trong test; dữ liệu thật của khách không được copy sang dev."
      }
    ]
  },

  "p04.m3.t4": {
    videos: [
      { id: "Jvdtx-Smffo", title: "PostgreSQL Backup & Point-In-Time Recovery", channel: "Scaling Postgres", lang: "en", minutes: 20, embed: true }
    ],
    sections: [
      {
        h: "Các loại backup",
        p: [
          "Hai chỉ số cần thống nhất với nghiệp vụ: RPO (được phép mất tối đa bao nhiêu dữ liệu, ví dụ 5 phút) và RTO (được phép mất bao lâu để khôi phục, ví dụ 1 giờ). Backup hàng đêm bằng pg_dump cho RPO tới 24 giờ; PITR cho RPO tính bằng giây đến phút."
        ],
        list: [
          "Logical backup (`pg_dump`): xuất schema và dữ liệu thành SQL hoặc định dạng nén. Linh hoạt: khôi phục một bảng, chuyển sang phiên bản Postgres mới. Chậm với DB lớn và chỉ là ảnh chụp tại một thời điểm.",
          "Physical backup (`pg_basebackup`, pgBackRest, WAL-G): sao chép file dữ liệu của cả cluster. Nhanh hơn với DB lớn, khôi phục toàn bộ cluster. Từ PostgreSQL 17, `pg_basebackup --incremental=<backup_manifest của bản trước>` chỉ sao chép phần thay đổi so với bản trước, ghép lại bằng `pg_combinebackup` khi restore. Tính năng này yêu cầu bật `summarize_wal = on` trên server trước khi tạo bản backup đầy đủ làm gốc.",
          "Snapshot đĩa/dịch vụ managed (RDS, Cloud SQL): nhanh và tiện, nhưng phụ thuộc nhà cung cấp.",
          "PITR (Point-In-Time Recovery): physical backup + lưu trữ liên tục WAL. Cho phép khôi phục về đúng thời điểm, ví dụ 14:32:10, một giây trước khi ai đó chạy nhầm `DELETE` không có WHERE."
        ]
      },
      {
        h: "pg_dump và pg_restore",
        p: [
          "Định dạng custom (`-Fc`) nén sẵn và cho phép `pg_restore` chọn đối tượng cần khôi phục, chạy song song với `--jobs`. Định dạng directory (`-Fd`) còn cho phép dump song song."
        ],
        code: {
          lang: "bash",
          file: "backup.sh",
          src: `# Dump định dạng custom
pg_dump -h db.internal -U backup -d app -Fc -f app_$(date +%Y%m%d_%H%M).dump

# Khôi phục sang DB mới để kiểm tra, chạy 4 luồng
createdb -h localhost -U postgres app_restore_test
pg_restore -h localhost -U postgres -d app_restore_test --jobs=4 --no-owner app_20260926_0200.dump

# Chỉ khôi phục một bảng
pg_restore -h localhost -U postgres -d app_restore_test -t orders app_20260926_0200.dump

# Kiểm tra nhanh dữ liệu sau khi restore
psql -h localhost -U postgres -d app_restore_test -c "SELECT COUNT(*), MAX(created_at) FROM orders;"`
        }
      },
      {
        h: "Backup chưa từng restore thử coi như chưa có",
        p: [
          "Rất nhiều sự cố thật cho thấy backup tồn tại nhưng không dùng được: file hỏng, thiếu quyền giải mã, thiếu WAL, script âm thầm lỗi từ ba tháng trước, hoặc chưa ai biết quy trình khôi phục mất bao lâu.",
          "Hãy tự động hoá việc restore định kỳ (ví dụ hàng tuần) vào một môi trường tạm, chạy vài truy vấn kiểm tra số dòng và bản ghi mới nhất, đo thời gian để so với RTO, rồi xoá môi trường đó. Có cảnh báo khi job backup hoặc restore thất bại.",
          "Áp dụng quy tắc 3-2-1: 3 bản sao, trên 2 loại lưu trữ khác nhau, 1 bản ở ngoài (khác region hoặc khác tài khoản cloud). Mã hoá backup và giới hạn quyền truy cập, vì backup chứa toàn bộ dữ liệu cá nhân của người dùng."
        ]
      }
    ],
    summary: [
      "pg_dump cho backup logic linh hoạt; physical backup + WAL archive cho PITR.",
      "Xác định RPO và RTO với nghiệp vụ để chọn chiến lược backup.",
      "Định dạng -Fc cho phép pg_restore chọn đối tượng và chạy song song.",
      "Tự động restore thử định kỳ và đo thời gian; backup chưa restore thử coi như chưa có.",
      "Quy tắc 3-2-1, mã hoá backup và giới hạn quyền truy cập."
    ],
    pitfalls: [
      "Chỉ lưu backup cùng server hoặc cùng tài khoản cloud với DB: một sự cố hoặc tài khoản bị chiếm là mất cả hai. Lưu một bản ở nơi tách biệt.",
      "Nghĩ replica là backup: lệnh `DELETE` nhầm được replicate sang replica ngay lập tức. Cần backup + PITR.",
      "Không giám sát job backup, nó lỗi âm thầm hàng tháng. Cảnh báo khi thất bại và khi bản backup mới nhất quá cũ."
    ],
    quiz: [
      {
        q: "Lúc 14:33 phát hiện ai đó đã xoá nhầm dữ liệu lúc 14:32. Cơ chế nào giúp khôi phục về 14:31 tốt nhất?",
        options: [
          "PITR: base backup + WAL archive",
          "Replica đồng bộ (synchronous)",
          "Bản pg_dump chạy lúc 2 giờ sáng",
          "Snapshot đĩa chụp lúc nửa đêm"
        ],
        answer: 0,
        explain: "PITR phát lại WAL đến đúng thời điểm mong muốn. pg_dump và snapshot đêm qua làm mất dữ liệu cả ngày; replica đã nhận lệnh xoá gần như ngay lập tức."
      },
      {
        q: "RPO là gì?",
        options: [
          "Thời gian tối đa để khôi phục hệ thống",
          "Lượng dữ liệu tối đa được phép mất",
          "Số bản backup tối thiểu cần giữ",
          "Tỉ lệ phần trăm thời gian hệ thống hoạt động"
        ],
        answer: 1,
        explain: "RPO (Recovery Point Objective) là mốc dữ liệu có thể quay về, tức lượng dữ liệu chấp nhận mất. Thời gian khôi phục là RTO."
      },
      {
        q: "Vì sao cần restore thử backup định kỳ?",
        options: [
          "Để file backup được nén nhỏ lại",
          "Vì pg_dump không chạy lại được nếu chưa restore",
          "Để chứng minh backup dùng được và đo RTO thật",
          "Để dọn dữ liệu cũ khỏi database production"
        ],
        answer: 2,
        explain: "Chỉ có restore mới chứng minh backup hợp lệ và đầy đủ, đồng thời cho bạn số đo thời gian để so với RTO."
      }
    ]
  },

  "p04.m4.t0": {
    videos: [
      { id: "XFMCmc9NL1o", title: "Redis là gì? | System Design #2 |  @Ông Dev ​", channel: "Ông Dev", lang: "vi", minutes: 12, embed: true },
      { id: "z_NbVtbgBJw", title: "What Is Redis Really About? Why Is It So Popular?", channel: "ByteByteGo", lang: "en", minutes: 9, embed: true }
    ],
    sections: [
      {
        h: "Redis là gì và vì sao nhanh?",
        p: [
          "Redis là kho dữ liệu key-value lưu trong RAM, mỗi thao tác thường chỉ tốn micro giây phía server. Các lệnh được thực thi tuần tự trên một luồng chính, nên mỗi lệnh là nguyên tử: `INCR` từ nhiều client đồng thời không bao giờ bị mất lượt đếm.",
          "Điểm mạnh của Redis không chỉ là tốc độ mà là các cấu trúc dữ liệu có sẵn. Bạn chọn đúng cấu trúc thì bài toán trở nên đơn giản. Redis có thể lưu xuống đĩa bằng RDB (snapshot) và AOF (nhật ký lệnh), nhưng hãy coi nó là nơi lưu dữ liệu có thể tái tạo, trừ khi bạn cấu hình và hiểu rõ mức độ bền vững. Redis 8 còn tích hợp sẵn JSON, time series và các cấu trúc xác suất vào bản chính."
        ]
      },
      {
        h: "Các cấu trúc chính và ứng dụng",
        p: [
          "Quy ước đặt tên key có tiền tố và dấu hai chấm như `user:42:profile`, `cache:product:7` giúp dễ quản lý và tránh đụng độ giữa các module."
        ],
        list: [
          "String: giá trị đơn, tối đa 512 MB. Dùng cho cache JSON, bộ đếm (`INCR`), cờ tính năng.",
          "Hash: map field → value trong một key, hợp để lưu object như session hay profile, sửa từng field không cần đọc cả object.",
          "List: danh sách có thứ tự, thêm/lấy ở hai đầu nhanh. Dùng cho hàng đợi đơn giản, danh sách hoạt động gần đây.",
          "Set: tập không trùng lặp. Dùng cho tag, danh sách user đã like, phép giao/hợp.",
          "Sorted Set: mỗi phần tử có score, tự sắp xếp. Hoàn hảo cho leaderboard, hàng đợi theo thời gian, sliding window rate limit.",
          "Stream: log chỉ thêm (append-only) với consumer group, có ACK. Dùng cho event, queue cần độ tin cậy cao hơn List hay Pub/Sub."
        ]
      },
      {
        h: "Lệnh thực tế",
        p: [
          "TTL (time to live) là thời gian sống của key. Khi hết hạn, Redis tự xoá key. Mọi dữ liệu cache đều nên có TTL để tránh phình bộ nhớ."
        ],
        code: {
          lang: "bash",
          file: "redis-cli",
          src: `# String + TTL: cache 5 phút
SET cache:product:7 '{"id":7,"name":"Tai nghe X"}' EX 300
TTL cache:product:7

# Bộ đếm lượt xem
INCR views:post:10

# Hash
HSET user:42 name "An" plan "pro"
HGET user:42 plan
HINCRBY user:42 login_count 1

# Set
SADD post:10:likes user:42 user:43
SISMEMBER post:10:likes user:42
SCARD post:10:likes

# Sorted Set: leaderboard
ZADD leaderboard 1500 user:42 1320 user:43
ZINCRBY leaderboard 50 user:43
ZRANGE leaderboard 0 9 REV WITHSCORES
ZREVRANK leaderboard user:42

# Stream + consumer group
XGROUP CREATE orders:events billing $ MKSTREAM
XADD orders:events * type paid order_id 1001
XREADGROUP GROUP billing worker-1 COUNT 10 BLOCK 5000 STREAMS orders:events >
XACK orders:events billing 1727330000000-0`
        }
      }
    ],
    summary: [
      "Redis chạy lệnh tuần tự trên một luồng chính nên mỗi lệnh là nguyên tử.",
      "Chọn cấu trúc theo bài toán: Hash cho object, Sorted Set cho xếp hạng, Stream cho event có ACK.",
      "Đặt TTL cho dữ liệu cache; đặt tên key có tiền tố rõ ràng.",
      "Coi Redis là nơi lưu dữ liệu có thể tái tạo trừ khi đã cấu hình persistence phù hợp."
    ],
    pitfalls: [
      "Dùng `KEYS *` trên production: lệnh duyệt toàn bộ key và chặn Redis. Dùng `SCAN` theo từng lô.",
      "Lưu một key khổng lồ (Hash hàng triệu field, String vài trăm MB): thao tác trên nó chặn luồng chính. Chia nhỏ theo khoá con.",
      "Không đặt TTL và không cấu hình `maxmemory-policy`, Redis đầy bộ nhớ rồi từ chối ghi. Dùng TTL và chính sách như `allkeys-lru` cho cache."
    ],
    quiz: [
      {
        q: "Cấu trúc nào phù hợp nhất cho bảng xếp hạng điểm người chơi?",
        options: ["List", "Set", "String", "Sorted Set"],
        answer: 3,
        explain: "Sorted Set giữ phần tử theo score, hỗ trợ lấy top-N và thứ hạng trong O(log n). List không tự sắp xếp; Set không có score."
      },
      {
        q: "Vì sao nhiều client cùng gọi `INCR` trên một key không bị mất lượt đếm?",
        options: [
          "Vì Redis chạy từng lệnh trọn vẹn trên một luồng chính",
          "Vì Redis bọc mỗi lệnh trong transaction Serializable",
          "Vì thư viện client tự khoá key trước khi gửi INCR",
          "Vì INCR luôn ghi xuống AOF trước khi trả kết quả"
        ],
        answer: 0,
        explain: "Mô hình thực thi tuần tự khiến mỗi lệnh chạy trọn vẹn trước lệnh tiếp theo. Không cần khoá từ phía client."
      },
      {
        q: "Điểm khác biệt quan trọng của Stream so với Pub/Sub?",
        options: [
          "Stream nhanh gấp đôi vì không cần lưu message",
          "Stream lưu message, consumer offline vẫn đọc lại được",
          "Pub/Sub lưu message vĩnh viễn, Stream thì có TTL",
          "Stream không giữ thứ tự, Pub/Sub thì có"
        ],
        answer: 1,
        explain: "Pub/Sub là fire-and-forget: subscriber không kết nối sẽ mất message. Stream là log lưu trữ có ID tăng dần, consumer group theo dõi message chưa ACK."
      }
    ]
  },

  "p04.m4.t1": {
    sections: [
      {
        h: "Ba chiến lược cache phổ biến",
        p: [
          "Cache chỉ đáng dùng khi dữ liệu được đọc nhiều hơn ghi và bạn chấp nhận được dữ liệu cũ trong một khoảng ngắn. Hãy đo tỉ lệ hit trước khi kết luận cache có hiệu quả."
        ],
        list: [
          "Cache-aside (lazy loading): ứng dụng đọc cache trước; nếu miss thì đọc DB rồi ghi vào cache. Khi cập nhật, ghi DB rồi xoá key cache. Phổ biến nhất vì đơn giản và chỉ cache dữ liệu thực sự được đọc.",
          "Write-through: mọi lần ghi đều ghi vào cache và DB cùng lúc (thường qua một lớp trung gian). Cache luôn mới, đổi lại ghi chậm hơn và cache chứa cả dữ liệu ít đọc.",
          "Write-behind (write-back): ghi vào cache trước, sau đó đẩy xuống DB bất đồng bộ theo lô. Ghi rất nhanh, nhưng nếu cache sập trước khi đẩy xuống thì mất dữ liệu. Chỉ hợp với dữ liệu như bộ đếm lượt xem."
        ]
      },
      {
        h: "Cache-aside và invalidation",
        p: [
          "Khi dữ liệu thay đổi, xoá key cache thường an toàn hơn ghi đè giá trị mới: hai request cập nhật đồng thời có thể ghi đè cache theo thứ tự sai, để lại giá trị cũ vĩnh viễn. Xoá key thì lần đọc sau sẽ tải lại từ DB.",
          "TTL là lưới an toàn: kể cả khi bạn quên invalidate ở đâu đó, dữ liệu sai cũng chỉ tồn tại tối đa bằng TTL. Với dữ liệu phức tạp (danh sách, trang tìm kiếm), invalidation chính xác rất khó, hãy dùng TTL ngắn hoặc gắn version vào key."
        ],
        code: {
          lang: "typescript",
          file: "product.cache.ts",
          src: `import Redis from 'ioredis';
const redis = new Redis(process.env.REDIS_URL!);

const TTL = 300; // giây

export async function getProduct(id: number) {
  const key = \`cache:product:\${id}\`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const product = await prisma.product.findUnique({ where: { id } });
  if (product) {
    // Jitter: TTL lệch ngẫu nhiên để các key không hết hạn cùng lúc
    const ttl = TTL + Math.floor(Math.random() * 60);
    await redis.set(key, JSON.stringify(product), 'EX', ttl);
  }
  return product;
}

export async function updateProduct(id: number, data: { name: string }) {
  const product = await prisma.product.update({ where: { id }, data });
  await redis.del(\`cache:product:\${id}\`); // xoá sau khi DB đã commit
  return product;
}`
        }
      },
      {
        h: "Chống cache stampede",
        p: [
          "Cache stampede (thundering herd) xảy ra khi một key nóng hết hạn và hàng nghìn request cùng miss, cùng lao vào DB tính lại một giá trị. DB quá tải và có thể sập dây chuyền."
        ],
        list: [
          "Khoá khi tính lại: chỉ request lấy được `SET lock:key token NX PX 5000` mới đọc DB; request khác chờ ngắn rồi đọc lại cache hoặc trả giá trị cũ.",
          "Request coalescing (single-flight): trong một instance, gom các lời gọi trùng key đang chờ vào cùng một Promise.",
          "Jitter TTL: thêm độ lệch ngẫu nhiên để nhiều key không hết hạn cùng lúc.",
          "Stale-while-revalidate / làm mới sớm: lưu kèm thời điểm hết hạn mềm, khi gần hết hạn thì một request làm mới ở nền trong khi vẫn trả giá trị cũ.",
          "Cache giá trị rỗng với TTL ngắn để chống cache penetration (truy vấn liên tục các id không tồn tại)."
        ]
      }
    ],
    summary: [
      "Cache-aside phổ biến nhất: đọc cache, miss thì đọc DB và ghi cache; cập nhật thì xoá key.",
      "Write-through giữ cache luôn mới; write-behind ghi nhanh nhưng có rủi ro mất dữ liệu.",
      "Xoá key an toàn hơn ghi đè; TTL là lưới an toàn cho invalidation.",
      "Chống stampede bằng lock, single-flight, jitter TTL và stale-while-revalidate."
    ],
    pitfalls: [
      "Xoá cache trước khi transaction DB commit: request khác kịp đọc dữ liệu cũ từ DB và ghi lại vào cache. Xoá sau khi commit.",
      "Cache dữ liệu theo user trong key chung (ví dụ `cache:cart` không có userId), lộ dữ liệu giữa người dùng. Luôn đưa đủ định danh vào key.",
      "Không cache kết quả \"không tìm thấy\", kẻ tấn công gửi id ngẫu nhiên đi thẳng vào DB. Cache giá trị rỗng với TTL ngắn."
    ],
    quiz: [
      {
        q: "Trong cache-aside, khi cập nhật sản phẩm bạn nên làm gì với cache?",
        options: [
          "Không làm gì, chờ key tự hết TTL",
          "Chạy FLUSHALL để xoá toàn bộ Redis",
          "Cập nhật DB rồi xoá key cache tương ứng",
          "Chỉ cập nhật cache, DB đồng bộ sau"
        ],
        answer: 2,
        explain: "Xoá key sau khi DB commit để lần đọc sau tải giá trị mới. Chờ TTL để lại dữ liệu cũ; xoá toàn bộ gây stampede; chỉ ghi cache là write-behind thiếu an toàn."
      },
      {
        q: "Cache stampede là gì?",
        options: [
          "Redis đầy bộ nhớ và bắt đầu từ chối ghi",
          "Key cache không có TTL nên tồn tại mãi",
          "Cache trả nhầm dữ liệu của user khác",
          "Key nóng hết hạn, rất nhiều request cùng dồn vào DB"
        ],
        answer: 3,
        explain: "Stampede là cơn bão request dồn xuống DB khi cache của key nóng biến mất. Giải pháp là lock, single-flight, jitter và làm mới sớm."
      },
      {
        q: "Rủi ro chính của write-behind là gì?",
        options: [
          "Mất dữ liệu chưa kịp đẩy xuống DB khi cache sập",
          "Mọi lần đọc đều phải đi xuống DB",
          "Chỉ dùng được với Memcached, không với Redis",
          "Tỉ lệ cache hit thấp hơn cache-aside"
        ],
        answer: 0,
        explain: "Write-behind coi cache là nơi ghi đầu tiên và đẩy xuống DB sau, nên sự cố cache trước khi flush sẽ làm mất dữ liệu."
      }
    ]
  },

  "p04.m4.t2": {
    videos: [
      { id: "a4yX7RUgTxI", title: "Top 5 Redis Use Cases", channel: "ByteByteGo", lang: "en", minutes: 6, embed: true },
      { id: "YV4ePyW3DO8", title: "Rate limiting with Redis: An essential guide", channel: "Redis", lang: "en", minutes: 6, embed: true }
    ],
    sections: [
      {
        h: "Session store và rate limiting",
        p: [
          "Khi chạy nhiều instance sau load balancer, session không thể nằm trong RAM của từng process. Lưu session trong Redis (Hash hoặc String có TTL) giúp mọi instance đọc cùng dữ liệu, và thu hồi session chỉ cần `DEL`.",
          "Rate limiting cũng cần trạng thái dùng chung. Cách đơn giản nhất là fixed window: `INCR` một key theo phút, đặt `EXPIRE` ở lần đầu. Nhược điểm là người dùng có thể dồn gấp đôi request quanh ranh giới hai cửa sổ. Sliding window dùng Sorted Set lưu timestamp từng request; token bucket thường viết bằng script Lua để đảm bảo nguyên tử."
        ],
        code: {
          lang: "typescript",
          file: "rate-limit.ts",
          src: `// Fixed window: tối đa 100 request/phút cho mỗi user
export async function allow(userId: string): Promise<boolean> {
  const windowKey = \`rl:\${userId}:\${Math.floor(Date.now() / 60_000)}\`;
  const [[, count]] = (await redis
    .multi()
    .incr(windowKey)
    .expire(windowKey, 60)
    .exec()) as [[Error | null, number], [Error | null, number]];
  return count <= 100;
}`
        }
      },
      {
        h: "Distributed lock",
        p: [
          "Khi nhiều instance cùng có thể làm một việc (gửi báo cáo, xử lý thanh toán của một đơn), bạn cần đảm bảo chỉ một nơi làm tại một thời điểm. Công thức cơ bản: `SET lock:<tên> <token_ngẫu_nhiên> NX PX <ms>`. `NX` chỉ đặt khi chưa tồn tại; `PX` để lock tự hết hạn nếu tiến trình chết.",
          "Khi nhả lock phải kiểm tra token là của mình rồi mới xoá, bằng script Lua để nguyên tử. Nếu chỉ `DEL`, bạn có thể xoá nhầm lock mà tiến trình khác vừa lấy sau khi lock của bạn hết hạn.",
          "Lưu ý quan trọng: lock dựa trên thời gian hết hạn không tuyệt đối an toàn, vì tiến trình có thể bị dừng (GC pause, mạng chậm) lâu hơn TTL. Với tác vụ cần đúng tuyệt đối, hãy kết hợp fencing token hoặc ràng buộc trong DB (UNIQUE, optimistic locking)."
        ],
        code: {
          lang: "bash",
          file: "redis-cli",
          src: `# Lấy lock trong 30 giây với token ngẫu nhiên
SET lock:report:2026-09-26 3f9a1c NX PX 30000

# Nhả lock an toàn: chỉ xoá nếu token khớp
EVAL "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end" 1 lock:report:2026-09-26 3f9a1c`
        }
      },
      {
        h: "Pub/Sub và queue",
        p: [
          "Pub/Sub gửi message tới mọi subscriber đang kết nối, không lưu lại. Hợp với tín hiệu tạm thời: đồng bộ WebSocket giữa các instance, báo xoá cache cục bộ. Subscriber mất kết nối sẽ mất message.",
          "Với job nền cần đảm bảo xử lý (gửi email, xử lý ảnh), hãy dùng queue có retry: BullMQ (xây trên Redis) phổ biến trong hệ Node.js/NestJS, hỗ trợ retry với backoff, delay, ưu tiên, giới hạn đồng thời. Redis Stream với consumer group là lựa chọn ở mức thấp hơn khi bạn muốn tự kiểm soát."
        ],
        code: {
          lang: "typescript",
          file: "email.queue.ts",
          src: `import { Queue, Worker } from 'bullmq';
const connection = { host: 'localhost', port: 6379 };

export const emailQueue = new Queue('email', { connection });
await emailQueue.add('welcome', { userId: 42 }, {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: true,
});

new Worker('email', async (job) => {
  await sendWelcomeEmail(job.data.userId);
}, { connection, concurrency: 10 });`
        }
      }
    ],
    summary: [
      "Redis giữ trạng thái dùng chung cho nhiều instance: session, rate limit, lock.",
      "Fixed window đơn giản nhưng có hiệu ứng biên; sliding window và token bucket chính xác hơn.",
      "Lock: `SET key token NX PX`, nhả bằng Lua kiểm tra token; lock theo thời gian không tuyệt đối an toàn.",
      "Pub/Sub không lưu message; job quan trọng dùng queue có retry như BullMQ hoặc Stream."
    ],
    pitfalls: [
      "Nhả lock bằng `DEL` không kiểm tra token, xoá nhầm lock của tiến trình khác.",
      "Dùng Pub/Sub để giao việc gửi email, worker restart đúng lúc là mất việc. Dùng queue có lưu trữ và ACK.",
      "`INCR` rồi `EXPIRE` bằng hai lời gọi riêng, tiến trình chết giữa chừng để lại key không bao giờ hết hạn. Dùng MULTI/pipeline hoặc Lua."
    ],
    quiz: [
      {
        q: "Vì sao cần token ngẫu nhiên khi dùng Redis lock?",
        options: [
          "Để lệnh SET NX chạy nhanh hơn",
          "Để khi nhả chỉ xoá lock nếu nó còn là của mình",
          "Để Redis mã hoá giá trị của key lock",
          "Vì SET NX bắt buộc giá trị phải ngẫu nhiên"
        ],
        answer: 1,
        explain: "Nếu lock của bạn đã hết hạn và tiến trình khác vừa lấy lại, DEL thẳng sẽ xoá lock của họ. So token trước khi xoá (nguyên tử bằng Lua) tránh điều đó."
      },
      {
        q: "Nhược điểm của rate limit fixed window là gì?",
        options: [
          "Không cài được bằng Redis INCR",
          "Tốn một phần tử Sorted Set cho mỗi request",
          "Có thể lọt gần gấp đôi giới hạn quanh ranh giới cửa sổ",
          "Key bộ đếm không thể đặt TTL"
        ],
        answer: 2,
        explain: "100 request cuối phút trước và 100 request đầu phút sau đều hợp lệ, tạo 200 request trong vài giây. Sliding window hoặc token bucket làm mượt điều này."
      },
      {
        q: "Công cụ nào phù hợp để gửi email chào mừng với retry khi lỗi?",
        options: ["Redis Pub/Sub", "Một biến toàn cục trong Node.js", "Lệnh KEYS", "BullMQ"],
        answer: 3,
        explain: "BullMQ lưu job trong Redis, hỗ trợ attempts và backoff. Pub/Sub không lưu message; biến toàn cục mất khi restart và không chia sẻ giữa instance."
      }
    ]
  },

  "p04.m4.t3": {
    videos: [
      { id: "hmGz79ae2AY", title: "MongoDB Data Modeling and Schema Fundamentals | From Relational to Document Model", channel: "MongoDB", lang: "en", minutes: 7, embed: true }
    ],
    sections: [
      {
        h: "Document database hoạt động thế nào?",
        p: [
          "MongoDB lưu dữ liệu dạng document (BSON, giống JSON có thêm kiểu như Date, ObjectId, Decimal128) trong các collection. Không bắt buộc schema cố định: hai document trong cùng collection có thể có trường khác nhau. Điều này hữu ích khi dữ liệu thật sự đa dạng, như catalog sản phẩm mà mỗi loại có bộ thuộc tính riêng.",
          "\"Schema linh hoạt\" không có nghĩa là không có schema. Schema chuyển từ database vào code ứng dụng. Bạn vẫn nên khai báo validation (JSON Schema validator của MongoDB, hoặc Mongoose/Zod ở tầng ứng dụng) để tránh dữ liệu rác."
        ]
      },
      {
        h: "Embed hay reference?",
        p: [
          "Câu hỏi thiết kế quan trọng nhất trong MongoDB. Quy tắc cơ bản: dữ liệu được đọc cùng nhau thì lưu cùng nhau."
        ],
        list: [
          "Embed (nhúng): đặt dữ liệu con bên trong document cha. Hợp với quan hệ \"thuộc về\", số lượng con có giới hạn, và luôn đọc cùng cha. Ví dụ: địa chỉ giao hàng và các dòng sản phẩm trong một đơn hàng. Một lần đọc lấy đủ dữ liệu, cập nhật trong một document là nguyên tử.",
          "Reference (tham chiếu): lưu ID và truy vấn riêng hoặc dùng `$lookup`. Hợp khi dữ liệu con tăng không giới hạn (bình luận của bài viết nổi tiếng), được chia sẻ bởi nhiều cha (tác giả), hoặc thường được truy cập độc lập.",
          "Giới hạn cứng: mỗi document tối đa 16 MB. Mảng nhúng tăng mãi là dấu hiệu nên chuyển sang reference."
        ],
        code: {
          lang: "javascript",
          file: "mongosh.js",
          src: `// Embed: đơn hàng chứa sẵn items và địa chỉ
db.orders.insertOne({
  userId: ObjectId("66f5a1b2c3d4e5f601234567"),
  status: "paid",
  shippingAddress: { city: "Hà Nội", street: "12 Láng Hạ" },
  items: [
    { productId: 7, name: "Tai nghe X", qty: 1, unitPrice: NumberDecimal("1990000") }
  ],
  createdAt: new Date()
});

// Reference: bình luận tách collection, index theo postId
db.comments.createIndex({ postId: 1, createdAt: -1 });
db.comments.find({ postId: ObjectId("66f5a1b2c3d4e5f601234568") })
  .sort({ createdAt: -1 }).limit(20);`
        }
      },
      {
        h: "Khi nào chọn MongoDB, khi nào ở lại Postgres?",
        p: [
          "MongoDB hợp với dữ liệu có cấu trúc thay đổi nhiều, truy cập chủ yếu theo từng document (lấy cả một hồ sơ, một cấu hình), cần scale ghi ngang bằng sharding. MongoDB có hỗ trợ transaction nhiều document, nhưng nếu nghiệp vụ của bạn cần nó ở khắp nơi, đó là dấu hiệu dữ liệu mang tính quan hệ.",
          "Postgres hợp với dữ liệu quan hệ chặt chẽ, nhiều JOIN, báo cáo, ràng buộc toàn vẹn. Với phần dữ liệu linh hoạt, cột `jsonb` của Postgres thường đủ dùng, giúp bạn không phải vận hành thêm một hệ thống. Lời khuyên thực dụng cho dự án mới: bắt đầu với Postgres, thêm MongoDB khi có lý do cụ thể."
        ]
      }
    ],
    summary: [
      "MongoDB lưu document BSON trong collection; schema linh hoạt nhưng vẫn cần validation.",
      "Embed khi dữ liệu con có giới hạn và luôn đọc cùng cha; reference khi con tăng không giới hạn hoặc được chia sẻ.",
      "Document tối đa 16 MB; cập nhật trong một document là nguyên tử.",
      "Dữ liệu quan hệ, nhiều JOIN: ưu tiên Postgres; jsonb thường đủ cho phần linh hoạt."
    ],
    pitfalls: [
      "Nhúng mảng bình luận không giới hạn vào bài viết, document phình tới giới hạn 16 MB và mỗi lần cập nhật rất nặng. Tách collection.",
      "Chọn MongoDB vì \"không cần thiết kế schema\", rồi dữ liệu mỗi nơi một kiểu. Luôn định nghĩa và validate schema.",
      "Mô hình hoá MongoDB y hệt bảng quan hệ rồi dùng `$lookup` khắp nơi, mất lợi thế của document và chậm. Thiết kế theo mẫu truy cập."
    ],
    quiz: [
      {
        q: "Địa chỉ giao hàng của một đơn hàng nên embed hay reference trong MongoDB?",
        options: [
          "Embed vào document đơn hàng",
          "Reference sang collection addresses",
          "Lưu ở một database khác",
          "Không lưu"
        ],
        answer: 0,
        explain: "Địa chỉ giao hàng thuộc về đơn, luôn đọc cùng đơn và là ảnh chụp tại lúc đặt. Embed giúp một lần đọc lấy đủ và không bị ảnh hưởng khi user đổi địa chỉ sau này."
      },
      {
        q: "Giới hạn kích thước mỗi document trong MongoDB là bao nhiêu?",
        options: ["1 MB", "16 MB", "512 MB", "Không giới hạn"],
        answer: 1,
        explain: "BSON document tối đa 16 MB. Dữ liệu lớn hơn cần tách document hoặc dùng GridFS cho file."
      },
      {
        q: "Tình huống nào gợi ý nên dùng reference thay vì embed?",
        options: [
          "Dữ liệu con luôn đọc cùng cha và có ít phần tử",
          "Dữ liệu con phải được cập nhật nguyên tử cùng cha",
          "Dữ liệu con tăng không giới hạn, hay truy vấn riêng",
          "Dữ liệu con nhỏ, cố định và không bao giờ thay đổi"
        ],
        answer: 2,
        explain: "Con tăng không giới hạn sẽ làm document phình to, và nếu được truy vấn độc lập thì collection riêng với index phù hợp hiệu quả hơn. Các trường hợp còn lại đều nghiêng về embed."
      }
    ]
  },

  "p04.m4.t4": {
    videos: [
      { id: "VfcRxtBKI54", title: "Types of Databases: Relational vs. Columnar vs. Document vs. Graph vs. Vector vs. Key-value & more", channel: "Anton Putra", lang: "en", minutes: 18, embed: true }
    ],
    sections: [
      {
        h: "Không có database tốt nhất, chỉ có phù hợp nhất",
        p: [
          "Mỗi loại NoSQL tối ưu cho một kiểu truy cập và đánh đổi những thứ khác. Chúng thường yêu cầu bạn thiết kế theo truy vấn (query-first): liệt kê các mẫu truy cập trước, rồi mới thiết kế key và bảng. Ngược với SQL, nơi bạn chuẩn hoá dữ liệu trước rồi truy vấn tùy ý sau.",
          "Với hầu hết sản phẩm, Postgres + Redis đã đủ. Chỉ thêm một hệ thống mới khi có yêu cầu cụ thể mà hai công cụ này không đáp ứng tốt, vì mỗi hệ thống thêm vào là thêm chi phí vận hành, backup, giám sát và học tập."
        ]
      },
      {
        h: "Bốn nhóm chính",
        p: [
          "Ví dụ thực tế: một nền tảng thương mại điện tử dùng Postgres cho đơn hàng, Redis cho cache và giỏ hàng, TimescaleDB cho metric, và Elasticsearch cho tìm kiếm sản phẩm."
        ],
        list: [
          "Key-value (DynamoDB): truy cập bằng partition key (và sort key tùy chọn) với độ trễ thấp ổn định ở mọi quy mô, serverless, tính phí theo request hoặc capacity. Truy vấn ngoài khoá cần secondary index; không có JOIN. Thường dùng single-table design dựa trên mẫu truy cập.",
          "Wide-column (Cassandra, ScyllaDB): dữ liệu phân tán theo partition key trên nhiều node, không có master, ghi rất nhanh nhờ cấu trúc LSM. Consistency có thể tinh chỉnh theo từng truy vấn (ONE, QUORUM, ALL). Hợp với log sự kiện, dữ liệu IoT, tin nhắn quy mô rất lớn.",
          "Graph (Neo4j): lưu node và cạnh là thành phần hạng nhất, duyệt quan hệ nhiều bước nhanh. Hợp với mạng xã hội (bạn của bạn), gợi ý, phát hiện gian lận qua chuỗi giao dịch.",
          "Time-series (TimescaleDB, InfluxDB): tối ưu cho dữ liệu gắn thời gian ghi liên tục, truy vấn theo khoảng thời gian, nén và tự xoá dữ liệu cũ. TimescaleDB là extension của Postgres nên bạn vẫn dùng SQL."
        ]
      },
      {
        h: "Ví dụ truy vấn",
        p: [
          "Hai ví dụ dưới cho thấy sự khác biệt về cách diễn đạt: Cypher của Neo4j mô tả mẫu đường đi, còn TimescaleDB là SQL bình thường cộng các hàm theo thời gian."
        ],
        code: {
          lang: "sql",
          file: "examples.sql",
          src: `-- TimescaleDB (extension của PostgreSQL)
CREATE TABLE metrics (
  time      timestamptz NOT NULL,
  device_id int NOT NULL,
  cpu       double precision
);
SELECT create_hypertable('metrics', by_range('time'));

SELECT time_bucket('5 minutes', time) AS bucket, device_id, avg(cpu)
FROM metrics
WHERE time > now() - interval '1 hour'
GROUP BY bucket, device_id
ORDER BY bucket;

-- Neo4j Cypher (không phải SQL): gợi ý "bạn của bạn"
-- MATCH (me:User {id: 42})-[:FOLLOWS]->(:User)-[:FOLLOWS]->(fof:User)
-- WHERE NOT (me)-[:FOLLOWS]->(fof) AND fof <> me
-- RETURN fof.name, count(*) AS mutual ORDER BY mutual DESC LIMIT 10;`
        }
      }
    ],
    summary: [
      "NoSQL thường thiết kế theo mẫu truy cập (query-first), đánh đổi tính linh hoạt truy vấn lấy quy mô hoặc tốc độ.",
      "DynamoDB: key-value serverless; Cassandra: wide-column ghi nhanh, consistency tinh chỉnh; Neo4j: duyệt quan hệ; TimescaleDB: time-series trên Postgres.",
      "Mỗi hệ thống thêm vào là thêm chi phí vận hành; chỉ thêm khi có nhu cầu rõ.",
      "Postgres + Redis đủ cho phần lớn sản phẩm giai đoạn đầu."
    ],
    pitfalls: [
      "Thiết kế bảng DynamoDB/Cassandra như bảng SQL chuẩn hoá rồi mới nghĩ truy vấn, sau đó không truy vấn được theo nhu cầu. Liệt kê mẫu truy cập trước.",
      "Chọn partition key có ít giá trị (ví dụ `country`), dữ liệu dồn vào một vài partition nóng. Chọn key phân tán đều.",
      "Thêm Neo4j chỉ để lưu quan hệ cha-con đơn giản mà recursive CTE của Postgres làm tốt."
    ],
    quiz: [
      {
        q: "Hệ thống nào phù hợp nhất cho gợi ý \"người bạn có thể biết\" qua nhiều bước quan hệ?",
        options: ["DynamoDB", "Redis String", "TimescaleDB", "Neo4j"],
        answer: 3,
        explain: "Graph database lưu cạnh như thành phần hạng nhất nên duyệt nhiều bước quan hệ hiệu quả. Các lựa chọn còn lại không tối ưu cho duyệt đồ thị."
      },
      {
        q: "Đặc điểm của cách thiết kế dữ liệu trong DynamoDB/Cassandra?",
        options: [
          "Liệt kê mẫu truy cập trước, rồi thiết kế key",
          "Chuẩn hoá tới 3NF trước, rồi truy vấn tùy ý",
          "Tách nhiều bảng nhỏ rồi JOIN khi đọc",
          "Không cần khoá, lọc bằng quét toàn bảng"
        ],
        answer: 0,
        explain: "Các hệ thống này truy cập hiệu quả chủ yếu qua key, không có JOIN, nên phải thiết kế từ truy vấn. Chuẩn hoá rồi truy vấn tùy ý là cách tiếp cận của SQL."
      },
      {
        q: "Ưu điểm của TimescaleDB so với một time-series DB riêng biệt là gì?",
        options: [
          "Không cần lưu dữ liệu xuống đĩa",
          "Dùng SQL và JOIN được với bảng nghiệp vụ trong Postgres",
          "Không cần cột thời gian trong bảng",
          "Chạy như một plugin của MongoDB"
        ],
        answer: 1,
        explain: "TimescaleDB chạy trong Postgres, bạn tận dụng SQL, backup và kinh nghiệm vận hành Postgres hiện có."
      }
    ]
  },

  "p04.m4.t5": {
    videos: [
      { id: "GRwIa-ce7RA", title: "Master Postgres Full-text Search in 5 Minutes", channel: "Supabase", lang: "en", minutes: 5, embed: true },
      { id: "ZP0NmfyfsoM", title: "What is Elasticsearch?", channel: "IBM Technology", lang: "en", minutes: 10, embed: true }
    ],
    sections: [
      {
        h: "Vì sao LIKE '%từ%' không đủ?",
        p: [
          "`WHERE title ILIKE '%tai nghe%'` phải quét toàn bảng (B-tree không giúp được với ký tự đại diện ở đầu), không hiểu biến thể từ, không xếp hạng mức độ liên quan, và không tìm được khi người dùng gõ sai thứ tự từ.",
          "Full-text search tách văn bản thành các token (từ), chuẩn hoá chúng (chữ thường, bỏ từ dừng, đưa về gốc từ theo ngôn ngữ), rồi xây index đảo ngược từ token → tài liệu. Truy vấn cũng được tách token tương tự và so khớp trên index."
        ]
      },
      {
        h: "Full-text trong PostgreSQL",
        p: [
          "`tsvector` là văn bản đã tách token; `tsquery` là truy vấn. Toán tử `@@` kiểm tra khớp, `ts_rank` chấm điểm liên quan, GIN index tăng tốc. `websearch_to_tsquery` hiểu cú pháp quen thuộc: cụm trong ngoặc kép, dấu trừ để loại từ, `or`.",
          "Postgres không có cấu hình ngôn ngữ tiếng Việt sẵn; cấu hình `simple` (chỉ tách từ và đưa về chữ thường) thường dùng cho tiếng Việt. Để tìm không dấu, có thể dùng extension `unaccent`, nhưng hàm này không được đánh dấu IMMUTABLE nên không dùng trực tiếp trong generated column; cần bọc bằng một hàm IMMUTABLE riêng hoặc lưu thêm cột đã bỏ dấu. Extension `pg_trgm` hỗ trợ tìm gần đúng, chịu lỗi chính tả nhẹ và tăng tốc `ILIKE '%...%'`."
        ],
        code: {
          lang: "sql",
          file: "fts.sql",
          src: `ALTER TABLE products ADD COLUMN search tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'B')
  ) STORED;

CREATE INDEX products_search_idx ON products USING gin (search);

SELECT id, name, ts_rank(search, q) AS rank
FROM products, websearch_to_tsquery('simple', 'tai nghe -"có dây"') AS q
WHERE search @@ q
ORDER BY rank DESC
LIMIT 20;

-- Tìm gần đúng bằng trigram
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX products_name_trgm ON products USING gin (name gin_trgm_ops);
SELECT name FROM products WHERE name % 'tai ngh' ORDER BY similarity(name, 'tai ngh') DESC LIMIT 5;`
        }
      },
      {
        h: "Khi nào cần Elasticsearch/OpenSearch?",
        p: [
          "Postgres full-text đủ cho tìm kiếm blog, tài liệu nội bộ, danh sách sản phẩm vừa phải. Không phải vận hành thêm hệ thống, dữ liệu luôn nhất quán với giao dịch.",
          "Elasticsearch/OpenSearch (xây trên Lucene) đáng cân nhắc khi cần: analyzer phong phú (từ đồng nghĩa, autocomplete, tách từ tiếng Việt qua plugin), xếp hạng BM25 tinh chỉnh, faceted search (đếm theo thương hiệu, khoảng giá) trên hàng triệu tài liệu, tìm kiếm log quy mô lớn.",
          "Đánh đổi: đây là một hệ thống riêng, dữ liệu phải đồng bộ từ DB chính (qua outbox pattern, CDC như Debezium, hoặc job định kỳ) nên luôn có độ trễ (eventual consistency). Postgres vẫn là nguồn sự thật, index tìm kiếm là bản sao có thể dựng lại."
        ]
      }
    ],
    summary: [
      "`ILIKE '%...%'` không dùng được B-tree, không xếp hạng và không hiểu ngôn ngữ.",
      "Postgres FTS: tsvector + tsquery + GIN; websearch_to_tsquery cho cú pháp tìm kiếm quen thuộc.",
      "Tiếng Việt thường dùng cấu hình `simple`; pg_trgm cho tìm gần đúng.",
      "Elasticsearch/OpenSearch cho tìm kiếm nâng cao, đổi lại phải đồng bộ dữ liệu và chấp nhận độ trễ."
    ],
    pitfalls: [
      "Dùng cấu hình `english` cho nội dung tiếng Việt, stemming tiếng Anh làm sai token. Dùng `simple` hoặc giải pháp chuyên cho tiếng Việt.",
      "Tính `to_tsvector(...)` trong WHERE mà index lại tạo trên biểu thức khác, planner không dùng được index. Dùng generated column hoặc index trên đúng biểu thức.",
      "Coi Elasticsearch là nguồn dữ liệu chính, mất dữ liệu khi cluster lỗi. Luôn dựng lại được index từ DB chính."
    ],
    quiz: [
      {
        q: "Loại index nào dùng cho cột tsvector?",
        options: ["B-tree", "Hash", "GIN", "Không cần index"],
        answer: 2,
        explain: "GIN là index đảo ngược từ token đến dòng, phù hợp với toán tử @@. B-tree và Hash so sánh cả giá trị nên không dùng được."
      },
      {
        q: "Vì sao thường dùng cấu hình `simple` cho tiếng Việt trong Postgres?",
        options: [
          "Vì simple là cấu hình duy nhất dùng được GIN",
          "Vì simple có sẵn từ điển đồng nghĩa tiếng Việt",
          "Vì simple tự bỏ dấu tiếng Việt khi tách từ",
          "Vì simple không áp stemming của ngôn ngữ khác"
        ],
        answer: 3,
        explain: "Postgres không có sẵn cấu hình tiếng Việt; simple chỉ tách từ và chuyển chữ thường, không có stemming hay từ dừng theo ngôn ngữ nên an toàn với tiếng Việt. Mọi cấu hình đều dùng được GIN; simple không tự bỏ dấu (cần unaccent) và không có từ đồng nghĩa."
      },
      {
        q: "Đánh đổi chính khi thêm Elasticsearch cho tìm kiếm là gì?",
        options: [
          "Thêm hệ thống phải vận hành và dữ liệu bị trễ",
          "Không tìm kiếm được nội dung tiếng Việt",
          "Không hỗ trợ xếp hạng mức độ liên quan",
          "Phải chuyển toàn bộ dữ liệu khỏi PostgreSQL"
        ],
        answer: 0,
        explain: "Elasticsearch mạnh về tìm kiếm nhưng là hệ thống riêng cần đồng bộ, dẫn tới eventual consistency và chi phí vận hành. Postgres vẫn là nguồn sự thật."
      }
    ]
  },

  "p04.m4.t6": {
    videos: [
      { id: "BHqjEjzAicA", title: "CAP Theorem Simplified", channel: "ByteByteGo", lang: "en", minutes: 6, embed: true }
    ],
    sections: [
      {
        h: "Định lý CAP nói gì?",
        p: [
          "Trong một hệ thống dữ liệu phân tán, CAP gồm ba tính chất: Consistency (mọi lần đọc thấy lần ghi mới nhất, hoặc nhận lỗi), Availability (mọi request tới node còn sống đều nhận phản hồi không lỗi), Partition tolerance (hệ thống tiếp tục hoạt động khi mạng giữa các node bị chia cắt).",
          "Cách hiểu đúng: phân vùng mạng (network partition) chắc chắn sẽ xảy ra trong hệ phân tán, nên P không phải là lựa chọn. Khi có phân vùng, bạn buộc phải chọn: giữ Consistency (từ chối request ở phía không chắc chắn có dữ liệu mới) hoặc giữ Availability (vẫn trả lời nhưng có thể là dữ liệu cũ). Câu \"chọn 2 trong 3\" dễ gây hiểu nhầm."
        ]
      },
      {
        h: "Ví dụ CP và AP",
        p: [
          "Chọn theo nghiệp vụ: số dư tài khoản, tồn kho khi thanh toán cần C. Bộ đếm lượt xem, feed mạng xã hội thường ưu tiên A."
        ],
        list: [
          "CP: khi mất kết nối tới đa số node, hệ thống từ chối ghi thay vì chấp nhận dữ liệu có thể mâu thuẫn. etcd, ZooKeeper (dựa trên đồng thuận Raft/ZAB) hành xử như vậy. Postgres primary + replica đồng bộ cũng nghiêng về C: nếu replica đồng bộ không phản hồi, commit sẽ chờ.",
          "AP: mỗi phía vẫn nhận ghi, sau đó hoà giải khi mạng phục hồi. Cassandra, DynamoDB (ở chế độ eventually consistent read) là ví dụ. Hợp với giỏ hàng, lượt like, nơi hiện dữ liệu cũ vài giây chấp nhận được.",
          "Nhiều hệ thống cho phép tinh chỉnh theo từng thao tác: Cassandra với consistency level QUORUM; DynamoDB với strongly consistent read."
        ]
      },
      {
        h: "PACELC: khi không có sự cố thì sao?",
        p: [
          "CAP chỉ nói về lúc có phân vùng. PACELC bổ sung: if Partition, chọn Availability hoặc Consistency; Else (khi bình thường), chọn Latency hoặc Consistency. Nghĩa là ngay cả khi mạng ổn, đồng bộ dữ liệu sang nhiều node để đảm bảo nhất quán mạnh cũng tốn thời gian.",
          "Ví dụ gần gũi: ứng dụng NestJS đọc từ Postgres read replica (replication bất đồng bộ) để giảm tải primary. Độ trễ thấp hơn, nhưng người dùng vừa cập nhật hồ sơ có thể đọc lại thấy dữ liệu cũ. Giải pháp thường gặp là \"read-your-writes\": đọc từ primary trong vài giây sau khi user đó ghi, hoặc với các màn hình quan trọng."
        ],
        code: {
          lang: "typescript",
          file: "read-routing.ts",
          src: `// Đọc từ primary nếu user vừa ghi trong 5 giây gần đây, ngược lại đọc replica
async function getProfile(userId: number) {
  const recentlyWrote = await redis.exists(\`recent-write:\${userId}\`);
  const db = recentlyWrote ? primaryDb : replicaDb;
  return db.user.findUnique({ where: { id: userId } });
}

async function updateProfile(userId: number, data: { bio: string }) {
  await primaryDb.user.update({ where: { id: userId }, data });
  await redis.set(\`recent-write:\${userId}\`, '1', 'EX', 5);
}`
        }
      }
    ],
    summary: [
      "Phân vùng mạng là không tránh khỏi; khi xảy ra, phải chọn giữa Consistency và Availability.",
      "CP từ chối phục vụ để giữ đúng; AP vẫn phục vụ và hoà giải sau.",
      "PACELC: khi không có phân vùng, vẫn phải đánh đổi giữa Latency và Consistency.",
      "Read replica bất đồng bộ là ví dụ đời thường của đánh đổi L/C; dùng read-your-writes khi cần."
    ],
    pitfalls: [
      "Hiểu CAP là \"chọn 2 trong 3\" rồi tuyên bố hệ thống là \"CA\": trong hệ phân tán không thể bỏ P.",
      "Đọc từ replica ngay sau khi ghi và báo lỗi \"cập nhật không thành công\" cho người dùng. Định tuyến read-your-writes về primary.",
      "Áp một mức nhất quán cho mọi dữ liệu. Hãy chọn theo từng loại dữ liệu và tác động nghiệp vụ."
    ],
    quiz: [
      {
        q: "Theo cách hiểu đúng của CAP, khi xảy ra phân vùng mạng hệ thống phải làm gì?",
        options: [
          "Bỏ Partition tolerance",
          "Chọn giữ Consistency hoặc giữ Availability",
          "Giữ được cả ba tính chất nếu phần cứng đủ mạnh",
          "Tự động chuyển sang SQL"
        ],
        answer: 1,
        explain: "Phân vùng là thực tế của hệ phân tán, không thể chọn bỏ. Khi nó xảy ra, bạn chỉ có thể ưu tiên C hoặc A, phần cứng mạnh không thay đổi điều đó."
      },
      {
        q: "Phần \"ELC\" trong PACELC nói về điều gì?",
        options: [
          "Khi có phân vùng, chọn giữa độ trễ và nhất quán",
          "Mã hoá dữ liệu",
          "Khi không có phân vùng, vẫn phải đánh đổi giữa độ trễ và nhất quán",
          "Tốc độ ghi đĩa"
        ],
        answer: 2,
        explain: "Else Latency or Consistency: ở trạng thái bình thường, đồng bộ để nhất quán mạnh làm tăng độ trễ. Phần PAC mới nói về lúc có phân vùng."
      },
      {
        q: "Dữ liệu nào thường nên ưu tiên Consistency hơn Availability?",
        options: [
          "Số lượt xem video",
          "Số người đang online",
          "Danh sách bài viết gợi ý",
          "Số dư ví khi thực hiện thanh toán"
        ],
        answer: 3,
        explain: "Sai số dư có thể gây mất tiền, nên thà từ chối tạm thời còn hơn trả kết quả sai. Các dữ liệu còn lại chấp nhận sai lệch nhỏ trong thời gian ngắn."
      }
    ]
  }
});
