/* Đích đến: 5 việc phải tự làm được. teach = bài dạy, proof = bài kiểm chứng.
 * tests/validate-course.mjs kiểm tra mọi id đều tồn tại và mỗi việc có đủ cả hai phía. */
window.MASTER = [
  {
    id: 'M1', t: 'Xây một API nhiều người dùng từ một trang yêu cầu',
    short: 'Validation, phân quyền, phân trang, idempotency, xử lý lỗi, test. Qua được bộ nghiệm thu bạn không viết, và người lạ chạy được bằng một lệnh.',
    d: 'Nhận một trang yêu cầu, tự thiết kế rồi viết API bằng NestJS và PostgreSQL. API phải qua bộ nghiệm thu hộp đen mà bạn không viết, và người khác clone về chạy được bằng một lệnh.',
    teach: ['p03.m1.t1', 'p03.m1.t2', 'p03.m1.t3', 'p03.m1.t4', 'p03.m2.t0', 'p03.m2.t1', 'p03.m2.t2', 'p03.m2.t4', 'p04.m3.t0', 'p05.m0.t2', 'p05.m1.t0', 'p06.m0.t3', 'p06.m0.t4', 'p07.m2.t0'],
    proof: [['lab', 'lab14'], ['lab', 'lab15'], ['lab', 'lab16'], ['kit', 'APICHECK'], ['kit', 'MUTANTS'], ['project', 'p03'], ['exam', 'p03']]
  },
  {
    id: 'M2', t: 'Tìm ra và sửa truy vấn chậm, chặn bán vượt kho',
    short: 'Đọc EXPLAIN để biết vì sao chậm, tái hiện race condition, sửa và chứng minh bằng con số trước và sau.',
    d: 'Nhận một database chậm và một chỗ bán vượt tồn kho. Tìm nguyên nhân bằng EXPLAIN, tái hiện race condition, sửa cả hai và đưa ra số đo trước, sau.',
    teach: ['p04.m1.t2', 'p04.m1.t3', 'p04.m2.t0', 'p04.m2.t1', 'p04.m2.t2', 'p04.m2.t3', 'p04.m1.t4', 'p04.m1.t5'],
    proof: [['kit', 'DBCLINIC'], ['exam', 'p04'], ['project', 'p04']]
  },
  {
    id: 'M3', t: 'Tìm, khai thác thử và vá lỗ hổng trong code lạ',
    short: 'Đọc một codebase chưa từng thấy, chỉ ra lỗ hổng, vá mà không làm hỏng tính năng, viết test để nó không quay lại.',
    d: 'Nhận một codebase lạ có lỗ hổng. Tìm ra, chứng minh khai thác được trên máy mình, vá mà không hỏng tính năng, rồi viết test để lỗi không quay lại.',
    teach: ['p05.m0.t2', 'p05.m0.t6', 'p05.m1.t0', 'p05.m2.t0', 'p05.m2.t1', 'p05.m2.t2', 'p05.m2.t3', 'p05.m2.t5', 'p05.m3.t3', 'p06.m0.t4'],
    proof: [['kit', 'VULNSHOP'], ['exam', 'p05'], ['project', 'p05']]
  },
  {
    id: 'M4', t: 'Đưa code từ merge lên production và quay lại được',
    short: 'Một image đi qua mọi môi trường, không secret trong git, có người duyệt, rollback dưới 2 phút, hạ tầng dựng lại được từ code.',
    d: 'Dựng pipeline từ merge tới production: dùng lại đúng một image, không có secret trong git, có bước duyệt, rollback dưới 2 phút. Hạ tầng xoá đi dựng lại được từ code.',
    teach: ['p07.m1.t0', 'p07.m1.t1', 'p08.m0.t4', 'p08.m0.t5', 'p08.m1.t5', 'p08.m1.t6', 'p08.m1.t9', 'p04.m3.t2', 'p08.m3.t5', 'p08.m3.t6', 'p08.m4.t0', 'p09.m2.t0', 'p09.m2.t2'],
    proof: [['kit', 'DEPLOYWATCH'], ['lab', 'lab03'], ['lab', 'lab04'], ['lab', 'lab05'], ['exam', 'p08'], ['project', 'p08'], ['project', 'p09']]
  },
  {
    id: 'M5', t: 'Lần từ cảnh báo tới nguyên nhân gốc, và trình bày một thiết kế',
    short: 'Tìm nguyên nhân bằng metric, log, trace trong 30 phút, viết postmortem; trình bày thiết kế hệ thống có con số trong 45 phút.',
    d: 'Từ một cảnh báo, lần ra nguyên nhân gốc bằng metric, log và trace trong 30 phút, xử lý rồi viết postmortem. Trình bày một thiết kế hệ thống có con số và đánh đổi trong 45 phút.',
    teach: ['p11.m0.t0', 'p11.m0.t1', 'p11.m0.t4', 'p11.m1.t0', 'p11.m1.t1', 'p11.m1.t2', 'p11.m1.t3', 'p12.m0.t6', 'p12.m3.t0', 'p12.m3.t2', 'p12.m4.t6'],
    proof: [['kit', 'INCIDENT'], ['kit', 'PAYGATE'], ['exam', 'p11'], ['exam', 'p12'], ['project', 'p11'], ['cap', 'capstone']]
  }
];
