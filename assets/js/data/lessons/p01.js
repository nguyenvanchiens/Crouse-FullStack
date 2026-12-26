/* Nội dung bài học chương p01 */
window.LESSON_CONTENT = window.LESSON_CONTENT || {};
Object.assign(window.LESSON_CONTENT, {
  "p01.m0.t0": {
    videos: [
      { id: "GKJh3vdat8A", title: "Watch This If You Don’t Understand Type Coercion", channel: "Web Dev Simplified", lang: "en", minutes: 8, embed: true }
    ],
    sections: [
      {
        h: "Primitive và reference: giá trị nằm ở đâu",
        p: [
          "Bài này nối tiếp phần Nhập môn lập trình ở cuối chương 00. Bạn cần tự viết được một hàm duyệt mảng object bằng vòng lặp; nếu chưa, quay lại đó trước. Từ đây ta đi vào những chỗ JavaScript hay làm người ta sai.",
          "JavaScript có 7 kiểu primitive (kiểu đơn giản): `string`, `number`, `bigint`, `boolean`, `undefined`, `null` và `symbol`. Mọi thứ còn lại (object, mảng, hàm, Date, Map...) đều là object, tức kiểu reference (tham chiếu).",
          "Primitive là bất biến và được so sánh theo giá trị. Khi bạn gán `let b = a` với `a` là số, `b` nhận một bản sao độc lập. Với object, biến chỉ giữ một tham chiếu tới vùng nhớ. Gán `const b = a` rồi sửa `b.name` thì `a.name` cũng đổi, vì cả hai cùng trỏ vào một object.",
          "Lỗi thật hay gặp: cả chương trình dùng chung một object cấu hình mặc định, một hàm sửa thẳng vào nó cho tiện, và từ lúc đó mọi nơi khác nhận giá trị đã bị sửa. Trên server, việc này làm dữ liệu của người dùng này lọt sang người dùng khác."
        ],
        code: {
          lang: "javascript",
          file: "reference.mjs",
          src: `const defaults = { retries: 3, timeoutMs: 1000 };

const cfgA = defaults;          // cùng tham chiếu
cfgA.retries = 10;
console.log(defaults.retries);  // 10: defaults bị sửa theo!

const cfgB = { ...defaults, retries: 5 }; // object mới
console.log(cfgB.retries, defaults.retries); // 5 10

const p = { a: 1 };
const q = { a: 1 };
console.log(p === q);           // false: hai object khác nhau dù nội dung giống
console.log("abc" === "abc");   // true: chuỗi so sánh theo giá trị`
        }
      },
      {
        h: "== và ===, truthy và falsy",
        p: [
          "`===` so sánh cả kiểu và giá trị, không ép kiểu. `==` ép kiểu trước khi so sánh theo một bảng quy tắc khá rối: `'0' == 0` là true, `[] == false` là true, `null == undefined` là true. Quy tắc an toàn: luôn dùng `===`. Ngoại lệ duy nhất hay gặp là `x == null` để bắt cả `null` lẫn `undefined`.",
          "Giá trị falsy gồm: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Mọi thứ khác là truthy, kể cả `'0'`, `[]` và `{}`. Vì vậy `const limit = options.limit || 20` biến limit `0` (số) thành `20`. Dùng `??` thì chỉ `null` và `undefined` bị thay."
        ]
      },
      {
        h: "Ép kiểu: đổi sang số ngay ở cửa vào",
        p: [
          "Dữ liệu từ bên ngoài (ô nhập, tham số trên URL, file CSV, biến môi trường) gần như luôn là chuỗi. Dấu `+` với một chuỗi là phép nối, còn `-`, `*`, `/` thì tự đổi sang số. Nên cùng một giá trị mà cộng thì sai, trừ thì đúng.",
          "Quy tắc: đổi kiểu một lần ngay khi nhận dữ liệu, kiểm tra kết quả, rồi bên trong chỉ dùng số. Với tham số trên URL, `??` một mình không đủ: `Number('abc')` là `NaN`, và `NaN ?? 20` vẫn là `NaN`."
        ],
        code: {
          lang: "javascript",
          file: "coercion.mjs",
          src: `console.log("5" + 3);                // "53": nối chuỗi
console.log("5" - 3);                // 2
console.log(Number(""));             // 0, không phải NaN!
console.log(Number("12abc"));        // NaN: có ký tự lạ là hỏng cả chuỗi
console.log(parseInt("12abc", 10));  // 12: đọc được tới đâu lấy tới đó
console.log(Number(null), Number(undefined)); // 0 NaN

function toInt(raw, fallback) {
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isInteger(n) ? n : fallback;
}
console.log(toInt("0", 20), toInt("", 20), toInt("abc", 20)); // 0 20 20`
        }
      },
      {
        h: "NaN và số thực dấu phẩy động",
        p: [
          "`number` trong JS là số thực 64-bit theo chuẩn IEEE 754. Số như 0.1 không biểu diễn chính xác được ở hệ nhị phân, nên `0.1 + 0.2` cho ra `0.30000000000000004`. Số nguyên chỉ an toàn tới `Number.MAX_SAFE_INTEGER` (2^53 - 1). Id kiểu `bigint` từ PostgreSQL vượt ngưỡng này nên driver thường trả về dạng string.",
          "`NaN` là kết quả của phép toán không hợp lệ, ví dụ `Number('abc')`. Điểm lạ: `NaN !== NaN`. Hãy kiểm tra bằng `Number.isNaN(x)`, đừng dùng `isNaN` toàn cục vì nó ép kiểu trước."
        ],
        list: [
          "Tiền tệ: lưu theo đơn vị nhỏ nhất (đồng, cent) bằng số nguyên, hoặc dùng kiểu `numeric` ở database và thư viện decimal ở code.",
          "So sánh số thực: đừng dùng `===`. Dùng ngưỡng, ví dụ `Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))`. `Number.EPSILON` quá nhỏ: cộng 100 lần 19.99 được 1999.0000000000007, so bằng EPSILON vẫn bị coi là khác 1999.",
          "Số rất lớn: dùng `bigint` (`123n`), nhưng lưu ý `JSON.stringify` không serialize được bigint."
        ],
        code: {
          lang: "javascript",
          file: "money.mjs",
          src: `console.log(0.1 + 0.2 === 0.3);           // false
console.log(Number.isNaN(Number("abc")));  // true

// Tính tiền bằng số nguyên (đơn vị: đồng)
const priceVnd = 19_990;
const qty = 3;
console.log(priceVnd * qty);               // 59970, chính xác

const opts = { limit: 0 };
console.log(opts.limit || 20);             // 20: mất giá trị 0 hợp lệ
console.log(opts.limit ?? 20);             // 0: chỉ thay khi null/undefined`
        }
      }
    ],
    summary: [
      "Primitive so sánh và sao chép theo giá trị; object so sánh và gán theo tham chiếu.",
      "Luôn dùng `===`; dùng `??` thay cho `||` khi 0 hoặc chuỗi rỗng là giá trị hợp lệ.",
      "Dữ liệu từ bên ngoài là chuỗi: đổi sang số một lần ở cửa vào, kiểm tra bằng `Number.isInteger`, rồi mới dùng.",
      "Số trong JS là IEEE 754: không dùng số thực để tính tiền, cẩn thận với số nguyên vượt 2^53 - 1.",
      "Kiểm tra NaN bằng `Number.isNaN`, vì `NaN !== NaN`."
    ],
    pitfalls: [
      "Viết `limit || 20` cho một số có thể bằng 0. Triệu chứng: người dùng đặt 0 mà hệ thống chạy với 20, không có lỗi nào trong log. Dùng `??` sau khi đã đổi sang số.",
      "Cộng một tham số lấy từ URL: `page + 1` ra `\"21\"` thay vì 3. Phép trừ vẫn đúng nên lỗi chỉ lộ ở một chỗ. Đổi sang số ngay khi nhận.",
      "Tưởng `Number('')` là `NaN`. Nó là `0`, nên ô để trống thành số 0 hợp lệ và lọt qua mọi kiểm tra `Number.isNaN`.",
      "Sửa trực tiếp object dùng chung vì tưởng phép gán tạo bản sao. Triệu chứng: giá trị đổi ở nơi không ai đụng tới. Tạo object mới bằng spread.",
      "Đổi id `bigint` từ database thành `number`. Id trên 2^53 bị làm tròn, và bạn đọc nhầm bản ghi của người khác. Giữ dạng chuỗi."
    ],
    quiz: [
      {
        q: "Đồng nghiệp viết bốn phép so sánh sau. Phép nào cho `true`?",
        options: ["`Number('x') === Number('x')`", "`['a'] === ['a']`", "`null == undefined`", "`'0' === 0`"],
        answer: 2,
        explain: "`==` coi `null` và `undefined` là bằng nhau. `Number('x')` là `NaN` và `NaN` không bằng chính nó, hai mảng là hai tham chiếu khác nhau, còn `===` không ép kiểu nên chuỗi `'0'` khác số `0`."
      },
      {
        q: "`const page = Number(raw) || 1`, trong đó `raw` lấy từ URL. Muốn trang 0 được giữ là 0, còn thiếu hoặc gõ chữ thì về 1. Sửa thế nào cho đúng?",
        options: ["Đổi `||` thành `??`, vì `??` không coi 0 là thiếu", "Đổi sang số, rồi chỉ dùng khi `Number.isInteger(n)`", "So sánh `raw == 0` trước, còn lại giữ nguyên `||`", "Dùng `parseInt(raw) ?? 1` để bỏ qua các ký tự lạ"],
        answer: 1,
        explain: "Kiểm tra `Number.isInteger(n)` giữ được 0 và loại được `NaN`. Đổi `||` thành `??` là bẫy: `Number(undefined)` và `Number('abc')` là `NaN`, mà `??` không thay `NaN`, nên trang thành `NaN`. `raw == 0` đúng với cả chuỗi rỗng."
      },
      {
        q: "Giỏ hàng cộng 3 món giá 19.99 đô la và bị lệch một phần rất nhỏ so với cổng thanh toán. Cách sửa nào đúng gốc?",
        options: ["Giữ `number` thập phân, làm tròn một lần ở kết quả cuối", "Lưu và tính theo cent bằng số nguyên, chỉ chia khi hiển thị", "Lưu giá dạng chuỗi rồi `parseFloat` ngay trước khi cộng", "Gọi `toFixed(2)` sau mỗi phép cộng rồi đổi lại thành số"],
        answer: 1,
        explain: "Số nguyên theo đơn vị nhỏ nhất không có sai số. Làm tròn ở cuối trông ổn với giỏ nhỏ nhưng sai số vẫn cộng dồn, và khi so với tổng của bên khác sẽ có lúc lệch 1 cent. `parseFloat` và `toFixed` đều vẫn đi qua số thực."
      }
    ]
  },

  "p01.m0.t1": {
    videos: [
      { id: "xtQtGKL0NCI", title: "Closure trong JavaScript | JavaScript nâng cao", channel: "F8 Official", lang: "vi", minutes: 41, embed: true },
      { id: "3MLhU1DrUxM", title: "Hoisting trong Javascript | JavaScript nâng cao", channel: "F8 Official", lang: "vi", minutes: 11, embed: true }
    ],
    sections: [
      {
        h: "Lexical scope: phạm vi được quyết định khi viết code",
        p: [
          "JavaScript dùng lexical scope. Một biến nhìn thấy được ở đâu phụ thuộc vào vị trí bạn khai báo nó trong mã nguồn, không phụ thuộc vào nơi hàm được gọi. Khi tìm một biến, engine tìm ở scope hiện tại, rồi lần ra các scope bao ngoài cho tới global. Chuỗi này gọi là scope chain.",
          "`var` có phạm vi hàm (function scope). `let` và `const` có phạm vi khối (block scope), tức chỉ sống trong cặp `{}` gần nhất như `if`, `for`. Code hiện đại nên dùng `const` mặc định, `let` khi cần gán lại, và gần như không dùng `var`."
        ]
      },
      {
        h: "Hoisting và Temporal Dead Zone",
        p: [
          "Trước khi chạy một scope, engine đăng ký tất cả khai báo trong đó. Hiện tượng này gọi là hoisting. Khai báo `function` được hoist cả phần thân, nên gọi được trước dòng khai báo. Biến `var` được hoist và khởi tạo bằng `undefined`.",
          "`let`, `const` và `class` cũng được hoist, nhưng không được khởi tạo. Từ đầu scope tới dòng khai báo, biến nằm trong Temporal Dead Zone (TDZ). Truy cập trong vùng này ném `ReferenceError`. TDZ giúp bạn phát hiện lỗi dùng biến trước khi gán, thay vì âm thầm nhận `undefined` như `var`."
        ],
        code: {
          lang: "javascript",
          file: "src/hoisting.js",
          src: `console.log(greet("An")); // chạy được: function được hoist cả thân
function greet(name) { return "Xin chào " + name; }

console.log(a); // undefined (var)
var a = 1;

try {
  console.log(b); // ReferenceError: đang ở TDZ
} catch (e) { console.log(e.name); }
let b = 2;

for (var i = 0; i < 3; i++) setTimeout(() => console.log("var", i)); // 3 3 3
for (let j = 0; j < 3; j++) setTimeout(() => console.log("let", j)); // 0 1 2`
        }
      },
      {
        h: "Closure: hàm nhớ môi trường nơi nó được tạo",
        p: [
          "Closure là khi một hàm giữ được tham chiếu tới các biến của scope bao ngoài, kể cả sau khi hàm ngoài đã chạy xong. Engine không giải phóng các biến đó vì vẫn còn hàm bên trong dùng tới.",
          "Closure cho bạn cách giữ trạng thái riêng mà bên ngoài không sửa được: bộ đếm lượt dùng thử, cache của một hàm, số lần nhập sai mật khẩu. Vòng lặp `let` in ra 0 1 2 ở ví dụ trên cũng nhờ mỗi vòng tạo một biến mới cho closure bắt lấy.",
          "Một ứng dụng nữa là debounce: ô tìm kiếm chỉ gửi yêu cầu khi người dùng ngừng gõ 300 ms. Hàm trả về phải nhớ mã hẹn giờ của lần gõ trước để huỷ nó, và chỗ nhớ đó là closure. (`setTimeout(fn, ms)` hẹn chạy `fn` sau `ms` mili giây; bài Event loop giải thích kỹ.)"
        ],
        code: {
          lang: "javascript",
          file: "trial-counter.mjs",
          src: `function createCounter(limit) {
  let count = 0; // trạng thái riêng, bên ngoài không truy cập được
  return {
    hit() {
      if (count >= limit) return false;
      count++;
      return true;
    },
    reset() { count = 0; },
  };
}

const an = createCounter(2);
const binh = createCounter(2);              // bộ đếm khác, không dính tới an
console.log(an.hit(), an.hit(), an.hit());  // true true false
console.log(binh.hit());                    // true

function debounce(fn, ms) {
  let timer;                                // closure nhớ lần hẹn giờ trước
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
const search = debounce((q) => console.log("tìm:", q), 50);
search("á"); search("áo"); search("áo khoác"); // chỉ in một dòng: tìm: áo khoác`
        }
      }
    ],
    summary: [
      "Lexical scope: phạm vi biến do vị trí khai báo trong code quyết định.",
      "`let`/`const` có block scope và TDZ; `var` có function scope và được khởi tạo `undefined`.",
      "Closure giữ tham chiếu tới biến ngoài, dùng để giữ trạng thái riêng như bộ đếm, cache, mã hẹn giờ.",
      "Mặc định dùng `const`, chỉ dùng `let` khi cần gán lại."
    ],
    pitfalls: [
      "Dùng `var` trong vòng lặp có callback chạy sau. Triệu chứng: mọi callback cùng thấy giá trị cuối, ví dụ gửi 3 email mà cả 3 đều tới người cuối danh sách. Dùng `let`.",
      "Đặt biến trạng thái ở ngoài hàm tạo thay vì bên trong. Triệu chứng: hai bộ đếm tưởng là riêng lại tăng cùng nhau, vì chúng dùng chung một biến.",
      "Closure sống lâu (nằm trong cache hoặc trong hẹn giờ lặp) mà giữ một object lớn. Bộ nhớ tăng dần cho tới khi tiến trình bị giết. Chỉ bắt đúng giá trị cần dùng.",
      "Nghĩ rằng đọc `let` trước dòng khai báo sẽ nhận `undefined`. Thực tế là `ReferenceError` do TDZ."
    ],
    quiz: [
      {
        q: "Đoạn `console.log(x); let x = 5;` cho kết quả gì?",
        options: ["In ra `undefined`, vì `x` đã được hoist", "In ra 5, vì engine đọc khai báo trước", "Ném `ReferenceError` ở dòng đầu", "Ném `SyntaxError`, không dòng nào chạy"],
        answer: 2,
        explain: "`let` được hoist nhưng chưa khởi tạo, nên đọc trước dòng khai báo là nằm trong TDZ và ném `ReferenceError`. In ra `undefined` là hành vi của `var`. Cú pháp vẫn hợp lệ nên không phải `SyntaxError`."
      },
      {
        q: "`const a = createCounter(2); const b = createCounter(2);` với hàm ở ví dụ trên. Gọi `a.hit()` hai lần rồi gọi `b.hit()`. Lần gọi `b.hit()` trả về gì?",
        options: ["`false`, vì `count` đã lên 2 sau hai lần gọi trước", "`true`, vì mỗi lần gọi `createCounter` tạo một `count` riêng", "`false`, vì hai object trả về dùng chung một closure", "`undefined`, vì `count` bị huỷ khi `createCounter` chạy xong"],
        answer: 1,
        explain: "Mỗi lần gọi hàm ngoài tạo một scope mới với một biến `count` mới, nên `b` đếm từ 0. Biến không bị huỷ khi hàm ngoài chạy xong, vì hàm bên trong còn dùng tới nó. Muốn dùng chung thì phải đặt `count` ở ngoài hàm tạo."
      },
      {
        q: "`for (var i = 0; i < 3; i++) setTimeout(() => send(users[i]))`. Danh sách có 3 người. Chuyện gì xảy ra?",
        options: ["Gửi lần lượt cho cả 3 người, đúng thứ tự trong mảng", "Cả 3 lần đều gọi `send(undefined)`, vì `i` đã là 3", "Cả 3 lần đều gửi cho người cuối, vì `i` dừng ở 2", "Chỉ gửi được người đầu, vì `i` bị khoá trong TDZ"],
        answer: 1,
        explain: "`var` chỉ có một biến `i` dùng chung. Khi callback chạy, vòng lặp đã xong và `i` là 3, mà `users[3]` không tồn tại. Nhiều người nghĩ `i` dừng ở 2, nhưng vòng lặp chỉ thoát khi `i < 3` sai. Đổi sang `let` là đủ."
      }
    ]
  },

  "p01.m0.t2": {
    videos: [
      { id: "ii1Ra_zLDIo", title: "This keyword trong JavaScript | JavaScript nâng cao", channel: "F8 Official", lang: "vi", minutes: 25, embed: true },
      { id: "Wi-khBYt658", title: "Object prototype(cơ bản) trong JavaScript", channel: "F8 Official", lang: "vi", minutes: 8, embed: true }
    ],
    sections: [
      {
        h: "Viết một class từ đầu",
        p: [
          "Khi nhiều object có cùng dữ liệu và cùng hành vi, bạn mô tả chúng một lần bằng `class` rồi tạo từng object bằng `new`. Hàm `constructor` chạy lúc tạo và gán giá trị ban đầu; bên trong class, `this` là object đang được dùng.",
          "Tên bắt đầu bằng `#` là private field: chỉ code bên trong class đọc và ghi được. `get` tạo thuộc tính chỉ đọc tính bằng code. `static` gắn hàm vào chính class, không phải vào từng object. `extends` tạo lớp con; constructor của lớp con phải gọi `super(...)` trước khi dùng `this`."
        ],
        code: {
          lang: "javascript",
          file: "account.mjs",
          src: `class Account {
  #balance = 0;                       // private: ngoài class không đọc được
  constructor(owner) { this.owner = owner; }
  get balance() { return this.#balance; }
  deposit(amount) {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error("Số tiền không hợp lệ");
    this.#balance += amount;
  }
  withdraw(amount) {
    if (amount > this.#balance) throw new Error("Không đủ tiền");
    this.#balance -= amount;
  }
  static open(owner, amount) {        // gọi bằng Account.open(...)
    const a = new Account(owner);
    a.deposit(amount);
    return a;
  }
}

class SavingsAccount extends Account {
  constructor(owner, rate) {
    super(owner);                     // phải gọi trước khi dùng this
    this.rate = rate;
  }
  yearlyInterest() { return Math.round(this.balance * this.rate); }
}

const an = Account.open("An", 500_000);
an.withdraw(200_000);
console.log(an.owner, an.balance);    // An 300000
const s = new SavingsAccount("Bình", 0.05);
s.deposit(1_000_000);
console.log(s.yearlyInterest());      // 50000`
        }
      },
      {
        h: "4 quy tắc binding của this",
        p: [
          "`this` không được quyết định lúc viết hàm mà lúc gọi hàm. Với hàm thường, có 4 quy tắc theo thứ tự ưu tiên từ cao xuống thấp:"
        ],
        list: [
          "new binding: `new Foo()` tạo object mới và gán `this` cho object đó.",
          "Explicit binding: `fn.call(obj)`, `fn.apply(obj)`, `fn.bind(obj)` chỉ định `this` tường minh.",
          "Implicit binding: `obj.method()` thì `this` là `obj`, tức object đứng trước dấu chấm lúc gọi.",
          "Default binding: gọi trơn `fn()` thì `this` là `undefined` trong strict mode (module ES và class luôn strict), hoặc global object nếu không strict."
        ]
      },
      {
        h: "Arrow function và lỗi mất this",
        p: [
          "Arrow function không có `this` riêng. Nó lấy `this` từ scope bao ngoài lúc được tạo (lexical this), và `call`/`bind` không đổi được. Vì vậy arrow function rất hợp làm callback bên trong method.",
          "Lỗi kinh điển: truyền method làm callback, ví dụ `names.map(greeter.hello)`. `map` nhận được một hàm trần, nó gọi mà không có `greeter.` đứng trước, nên `this` là `undefined`. Cách sửa: `greeter.hello.bind(greeter)`, bọc bằng arrow `(n) => greeter.hello(n)`, hoặc khai báo method dạng class field arrow. Từ chương 03 bạn sẽ gặp lại đúng lỗi này khi đưa method cho router của web framework.",
          "Riêng `setTimeout` của Node gọi hàm với `this` là một object nội bộ tên Timeout. Khi đó có thể không có lỗi nào, chỉ ra `undefined` nằm lẫn trong kết quả, nên khó thấy hơn."
        ],
        code: {
          lang: "javascript",
          file: "lost-this.mjs",
          src: `class Greeter {
  prefix = "Xin chào ";
  hello(name) { return this.prefix + name; }
  helloArrow = (name) => this.prefix + name; // class field arrow: this cố định
}

const g = new Greeter();
const names = ["An", "Bình"];
try {
  names.map(g.hello);
} catch (e) { console.log(e.message); }
// Cannot read properties of undefined (reading 'prefix')

console.log(names.map((n) => g.hello(n)));   // [ 'Xin chào An', 'Xin chào Bình' ]
console.log(names.map(g.hello.bind(g)));     // như trên
console.log(names.map(g.helloArrow));        // như trên`
        }
      },
      {
        h: "Prototype chain: method của class nằm ở đâu",
        p: [
          "Mỗi object có một liên kết ẩn tới object khác gọi là prototype (xem bằng `Object.getPrototypeOf`). Khi truy cập thuộc tính không có trên object, engine tìm tiếp trên prototype, rồi prototype của prototype, cho tới `null`. Đó là prototype chain.",
          "`class` trong JS là cú pháp gọn viết trên cơ chế này. Method khai báo trong class nằm trên `Foo.prototype` và được mọi instance dùng chung, không sao chép vào từng object. `extends` nối prototype của lớp con vào lớp cha. Class vẫn có thêm vài hành vi riêng: bắt buộc gọi bằng `new`, luôn chạy strict mode, có private field `#x` thật sự."
        ],
        code: {
          lang: "javascript",
          file: "src/prototype.js",
          src: `class Animal { speak() { return "..."; } }
class Dog extends Animal { speak() { return "Gâu"; } }

const d = new Dog();
console.log(Object.getPrototypeOf(d) === Dog.prototype);           // true
console.log(Object.getPrototypeOf(Dog.prototype) === Animal.prototype); // true
console.log(d.hasOwnProperty("speak")); // false: method nằm trên prototype
console.log(typeof Dog);                // "function"`
        }
      }
    ],
    summary: [
      "Class gồm field, `constructor`, method; `#field` giấu dữ liệu, lớp con gọi `super(...)` trước khi dùng `this`.",
      "`this` được xác định lúc gọi hàm theo 4 quy tắc: new, explicit, implicit, default.",
      "Arrow function dùng `this` của scope bao ngoài và không bị `bind` thay đổi.",
      "Truyền method làm callback sẽ mất `this`; dùng `bind`, arrow wrapper hoặc class field arrow.",
      "Class là cách viết gọn trên prototype; method nằm trên prototype và được chia sẻ."
    ],
    pitfalls: [
      "Truyền `service.method` thẳng cho `map` hoặc một hàm nhận callback rồi gặp `Cannot read properties of undefined`. Với `setTimeout` của Node thì không có lỗi, chỉ ra `undefined`. Bind hoặc bọc bằng arrow.",
      "Quên `super(...)` trong constructor của lớp con: `ReferenceError: Must call super constructor in derived class before accessing 'this'`.",
      "Dùng arrow function làm method trong object literal rồi mong `this` là object đó. Arrow lấy `this` từ bên ngoài nên ra `undefined` khi đọc thuộc tính.",
      "Sửa prototype của kiểu dựng sẵn như `Array.prototype`. Mọi thư viện trong chương trình đều bị ảnh hưởng, và lỗi hiện ở nơi không liên quan."
    ],
    quiz: [
      {
        q: "Trong ES module: `const f = account.deposit; f(100);`. `this` bên trong `deposit` là gì?",
        options: ["`account`, vì hàm được lấy ra từ nó", "`globalThis`, vì hàm được gọi trơn", "`undefined`, vì không có gì đứng trước dấu chấm", "Chính hàm `f`, vì `f` là thứ đang được gọi"],
        answer: 2,
        explain: "`this` do cách gọi quyết định. Gọi trơn trong strict mode (module và class luôn strict) thì `this` là `undefined`. `account` chỉ là `this` khi gọi `account.deposit(...)`. `globalThis` là hành vi của chế độ không strict."
      },
      {
        q: "`setTimeout(report.send, 1000)` chạy không đúng vì mất `this`. Cách nào KHÔNG sửa được?",
        options: ["`setTimeout(() => report.send(), 1000)`", "`setTimeout(report.send.bind(report), 1000)`", "`setTimeout(report.send(), 1000)`", "Khai báo `send = () => {...}` trong class"],
        answer: 2,
        explain: "`report.send()` có dấu ngoặc nên chạy ngay lập tức, rồi đưa kết quả của nó (không phải hàm) cho `setTimeout`. Ba cách còn lại đều giữ đúng `this`: bọc arrow, bind, và class field arrow."
      },
      {
        q: "Một class có 5 method thường và bạn tạo 10.000 object từ nó. Có bao nhiêu bản của mỗi method trong bộ nhớ?",
        options: ["10.000 bản, mỗi object giữ riêng một bản của method", "Một bản trên prototype, mọi object cùng dùng", "Hai bản: một trên class, một trên object đầu tiên", "Không bản nào, method được tạo lại mỗi lần gọi"],
        answer: 1,
        explain: "Method thường nằm trên `ClassName.prototype` nên chỉ có một bản. 10.000 bản là trường hợp của class field dạng arrow (`send = () => {}`), vì field được tạo riêng cho từng object. Đó là cái giá của cách sửa bằng field arrow."
      }
    ]
  },

  "p01.m0.t3": {
    videos: [
      { id: "eiC58R16hb8", title: "JavaScript Visualized - Event Loop, Web APIs, (Micro)task Queue", channel: "Lydia Hallie", lang: "en", minutes: 13, embed: true }
    ],
    sections: [
      {
        h: "Vì sao cần event loop",
        p: [
          "Bài này cần Promise và `await`. Nhắc lại: Promise là một kết quả sẽ có sau; `then(fn)` đăng ký hàm chạy khi có kết quả; `await p` tạm dừng hàm hiện tại cho tới khi `p` xong rồi chạy tiếp phần còn lại. Nếu ba ý này còn lạ, đọc bài Promise & async/await trước.",
          "JavaScript chạy code của bạn trên một luồng duy nhất với một call stack. Nếu mọi thao tác I/O (đọc file, gọi database, gọi HTTP) đều chặn luồng này, server chỉ phục vụ được một request tại một thời điểm.",
          "Node.js giải quyết bằng cách giao I/O cho hệ điều hành và thread pool của libuv. Khi I/O xong, callback được xếp vào hàng đợi. Event loop là vòng lặp liên tục kiểm tra: nếu call stack rỗng thì lấy việc tiếp theo trong hàng đợi đưa vào chạy. Nhờ vậy một process Node phục vụ được hàng nghìn kết nối đồng thời, miễn là không có code nào chiếm CPU quá lâu. Hình dung một quán chỉ có một nhân viên: gọi món xong thì chuyển phiếu cho bếp rồi tiếp khách kế, không đứng chờ món chín. Nhưng nếu nhân viên đó ngồi đếm tiền 2 phút thì cả hàng phải chờ."
        ]
      },
      {
        h: "Microtask và macrotask",
        p: [
          "Có hai loại hàng đợi quan trọng. Macrotask (task) gồm callback của `setTimeout`, `setInterval`, I/O, `setImmediate`. Microtask gồm callback của Promise (`then`, `catch`, `finally`, phần sau `await`) và `queueMicrotask`.",
          "Quy tắc cốt lõi: sau mỗi macrotask, event loop chạy hết toàn bộ microtask queue, kể cả microtask mới sinh ra trong lúc chạy, rồi mới sang macrotask tiếp theo. Riêng Node còn có `process.nextTick`, thường được chạy trước cả Promise microtask (ngoại lệ: khi code đang chạy bên trong một microtask, ví dụ lúc thực thi module ESM, thì hàng đợi Promise được xả trước)."
        ],
        code: {
          lang: "javascript",
          file: "src/order.cjs",
          src: `console.log("1: sync");

setTimeout(() => console.log("6: timeout"), 0);

Promise.resolve().then(() => console.log("4: promise"));
queueMicrotask(() => console.log("5: microtask"));
process.nextTick(() => console.log("3: nextTick"));

(async () => {
  console.log("2: trong async, trước await");
  await null;
  console.log("5b: sau await");
})();

// Kết quả (CommonJS): 1, 2, 3, 4, 5, 5b, 6
// Lưu ý: chạy dưới dạng ESM (.mjs) thì "3: nextTick" in sau "5b",
// vì module ESM được thực thi bên trong một microtask.`
        }
      },
      {
        h: "Cách dự đoán thứ tự log và bài học cho backend",
        p: [
          "Khi đọc đề, hãy làm ba bước. Bước 1: chạy hết code đồng bộ, lưu ý thân hàm async chạy đồng bộ cho tới `await` đầu tiên. Bước 2: chạy nextTick rồi các microtask theo thứ tự được xếp. Bước 3: mới tới timeout và các macrotask.",
          "Bài học thực tế: code đồng bộ nặng như `JSON.parse` một file hàng chục MB, vòng lặp tính toán lớn hay hàm tên kết thúc bằng `Sync` sẽ chặn event loop. Trong thời gian đó mọi người dùng khác đều phải chờ, kể cả người chỉ xin một trang rất nhẹ. Cách xử lý: chia nhỏ công việc, chuyển sang `worker_threads` (luồng riêng của Node), hoặc đẩy sang một tiến trình chạy nền."
        ],
        list: [
          "Trên server, tránh `fs.readFileSync`, `crypto.pbkdf2Sync` trong code phục vụ người dùng. Trong script chạy một lần thì dùng được.",
          "Vòng đệ quy microtask (Promise tự gọi lại chính nó) có thể làm macrotask và I/O không bao giờ được chạy.",
          "Đo độ trễ của event loop trên hệ thống thật bằng `perf_hooks.monitorEventLoopDelay`."
        ],
        code: {
          lang: "javascript",
          file: "blocked.mjs",
          src: `const t0 = performance.now();
const since = () => Math.round((performance.now() - t0) / 50) * 50; // làm tròn 50 ms

setTimeout(() => console.log("hẹn 100 ms, thật ra chạy lúc ~" + since() + " ms"), 100);

// Giả làm việc tính toán nặng 500 ms, không có await nào
while (performance.now() - t0 < 500) {}
console.log("tính xong lúc ~" + since() + " ms");
// tính xong lúc ~500 ms
// hẹn 100 ms, thật ra chạy lúc ~500 ms: callback phải chờ hết việc đồng bộ`
        }
      }
    ],
    summary: [
      "JS chạy trên một luồng; event loop đưa callback từ hàng đợi vào call stack khi stack rỗng.",
      "Sau mỗi macrotask, toàn bộ microtask (Promise, queueMicrotask) được chạy hết.",
      "Trong Node, `process.nextTick` chạy trước Promise microtask; `setTimeout(fn, 0)` luôn chạy sau chúng.",
      "Code đồng bộ nặng chặn event loop và làm chậm mọi request khác."
    ],
    pitfalls: [
      "Dựa vào `setTimeout(fn, 0)` để chạy ngay. Nó chỉ xếp hàng và chạy sau mọi code đồng bộ và mọi microtask.",
      "Dùng hàm `*Sync` hoặc vòng lặp nặng trên server. Triệu chứng: mọi API cùng chậm một lúc, CPU một nhân 100%, database thì rảnh.",
      "Quên rằng thân hàm async trước `await` đầu tiên chạy đồng bộ. Gắn `async` vào một hàm tính toán nặng không làm nó bớt chặn.",
      "Đoán thứ tự `setTimeout(fn, 0)` và `setImmediate` ở code cấp ngoài cùng. Node không đảm bảo thứ tự hai cái này, nên đừng viết code dựa vào nó."
    ],
    quiz: [
      {
        q: "Thứ tự in của: `setTimeout(()=>log('A')); Promise.resolve().then(()=>log('B')); log('C');`",
        options: ["A B C", "C A B", "C B A", "B C A"],
        answer: 2,
        explain: "Code đồng bộ chạy trước nên C in đầu tiên. Sau đó là microtask của Promise (B), cuối cùng là macrotask của setTimeout (A). `C A B` là lỗi hay gặp khi nghĩ hai hàng đợi chạy theo thứ tự đăng ký."
      },
      {
        q: "Một API xuất báo cáo chạy vòng lặp CPU mất 2 giây. Cùng lúc có người gọi API `/ping` rất nhẹ trên cùng process. Người đó thấy gì?",
        options: ["Nhận kết quả ngay, vì `/ping` không liên quan tới báo cáo", "Nhận ngay, nếu hàm xuất báo cáo có khai báo `async`", "Phải chờ tới khi vòng lặp xong mới nhận được kết quả", "Nhận lỗi, vì Node tự huỷ request khi đang bận"],
        answer: 2,
        explain: "Code JS chạy trên một luồng. Luồng đang bận thì event loop không lấy được việc khác. Khai báo `async` không giúp gì khi bên trong không có `await` nào nhường lượt. Node cũng không tự chuyển việc sang luồng khác hay tự huỷ."
      },
      {
        q: "Một callback của `then` lại đăng ký thêm một `then` khác. Lúc đó đã có sẵn một `setTimeout` 0 ms đang chờ. `then` mới chạy khi nào?",
        options: ["Sau `setTimeout`, vì nó được đăng ký muộn hơn", "Trước `setTimeout`, vì hàng microtask được xả hết trước", "Ở vòng lặp sau, vì mỗi vòng chỉ chạy một microtask", "Cùng lúc với `setTimeout`, trên một luồng khác"],
        answer: 1,
        explain: "Sau mỗi macrotask, Node chạy hết hàng microtask, kể cả microtask mới sinh ra trong lúc xả. Thứ tự đăng ký chỉ có ý nghĩa trong cùng một hàng đợi. Vì vậy một chuỗi `then` tự nối mãi sẽ làm `setTimeout` không bao giờ tới lượt."
      }
    ]
  },

  "p01.m0.t4": {
    videos: [
      { id: "vn3tm0quoqE", title: "The Async Await Episode I Promised", channel: "Fireship", lang: "en", minutes: 12, embed: true }
    ],
    sections: [
      {
        h: "Promise và async/await hoạt động thế nào",
        p: [
          "Đọc file, gọi API, hỏi database đều mất thời gian. JavaScript không đứng chờ: nó đưa bạn một Promise, tức tờ phiếu hẹn, rồi làm việc khác.",
          "Promise là object đại diện cho một kết quả sẽ có trong tương lai. Nó có 3 trạng thái: pending, fulfilled, rejected. Khi đã chuyển sang fulfilled hoặc rejected thì không đổi nữa (settled).",
          "`async/await` là cú pháp trên Promise. Hàm `async` luôn trả về Promise. `await p` tạm dừng hàm hiện tại, nhường cho code khác chạy, và tiếp tục khi `p` settled. Nếu `p` rejected, `await` ném lỗi, nên bạn bắt bằng `try/catch` như code đồng bộ. Promise rejected mà không ai bắt sẽ gây `unhandledRejection`, và từ Node 15 mặc định làm process thoát."
        ]
      },
      {
        h: "Tự tạo Promise bằng new Promise",
        p: [
          "Phần lớn thời gian bạn dùng Promise do thư viện trả về. Bạn tự tạo khi cần bọc một hàm kiểu cũ nhận callback. `new Promise((resolve, reject) => {...})` chạy hàm bên trong ngay lập tức; gọi `resolve(giá_trị)` khi xong, `reject(lỗi)` khi hỏng.",
          "Hàm `sleep` dưới đây dùng rất nhiều khi thử code: nó giả một thao tác mất thời gian mà không cần mạng hay database."
        ],
        code: {
          lang: "javascript",
          file: "new-promise.mjs",
          src: `const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Hàm kiểu cũ: báo kết quả qua callback (lỗi, giá trị)
function readTemp(city, callback) {
  setTimeout(() => {
    if (city === "???") callback(new Error("Không có thành phố này"));
    else callback(null, 31);
  }, 10);
}

// Bọc lại thành hàm trả Promise để dùng được với await
function readTempAsync(city) {
  return new Promise((resolve, reject) => {
    readTemp(city, (err, value) => (err ? reject(err) : resolve(value)));
  });
}

console.log(await readTempAsync("Huế"));          // 31
try {
  await readTempAsync("???");
} catch (e) { console.log(e.message); }           // Không có thành phố này
await sleep(20);
console.log("xong");`
        }
      },
      {
        h: "Bốn hàm tổ hợp: all, allSettled, race, any",
        list: [
          "`Promise.all`: chờ tất cả thành công, trả mảng kết quả theo đúng thứ tự đầu vào. Chỉ cần một cái reject là reject ngay. Dùng khi cần đủ mọi dữ liệu.",
          "`Promise.allSettled`: chờ tất cả settled, không bao giờ reject, trả về `{ status, value | reason }`. Dùng khi gửi thông báo tới nhiều kênh và muốn biết cái nào lỗi.",
          "`Promise.race`: settle theo Promise đầu tiên settled, thành công hay lỗi đều được. Hay dùng để cài timeout.",
          "`Promise.any`: lấy Promise đầu tiên thành công, chỉ reject (với `AggregateError`) khi tất cả đều lỗi. Dùng khi gọi nhiều mirror và lấy cái nhanh nhất."
        ],
        p: [
          "Lưu ý: các hàm này không hủy những Promise còn lại. Promise thua trong `race` vẫn chạy tiếp. Muốn hủy thật sự, bạn cần `AbortController`."
        ]
      },
      {
        h: "Tránh await tuần tự không cần thiết",
        p: [
          "Lỗi hiệu năng phổ biến nhất là `await` lần lượt các thao tác độc lập với nhau. Nếu lấy user mất 50ms và lấy đơn hàng mất 80ms, chạy tuần tự tốn 130ms, chạy song song chỉ khoảng 80ms.",
          "Ngược lại, đừng `Promise.all` cả nghìn lời gọi cùng lúc: bên kia sẽ chặn bạn vì gọi quá nhanh, hoặc database hết kết nối. Với danh sách lớn, chia lô như hàm `inBatches` dưới đây. Chia lô có nhược điểm: một việc chậm giữ cả lô phải chờ. Cách tốt hơn là giữ luôn đủ N việc đang chạy, xong việc nào lấy việc kế tiếp; bạn sẽ tự viết hàm đó trong bài tập."
        ],
        code: {
          lang: "javascript",
          file: "dashboard.mjs",
          src: `const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const getUser = async (id) => { await sleep(50); return { id, name: "An" }; };
const getOrders = async (id) => { await sleep(80); return [{ id: "o1", userId: id }]; };

console.time("lần lượt");
const u = await getUser("u1");
const o = await getOrders("u1");
console.timeEnd("lần lượt");                       // khoảng 130 ms

console.time("song song");
const [user, orders] = await Promise.all([getUser("u1"), getOrders("u1")]);
console.timeEnd("song song");                      // khoảng 80 ms
console.log(user.name, orders.length);             // An 1

// Danh sách dài: chạy từng lô \`size\` việc
async function inBatches(items, size, fn) {
  const out = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  }
  return out;
}
console.log(await inBatches([1, 2, 3, 4, 5], 2, async (n) => n * 10)); // [ 10, 20, 30, 40, 50 ]`
        }
      },
      {
        h: "Giới hạn thời gian chờ",
        p: [
          "Lời gọi mạng không có giới hạn thời gian có thể treo rất lâu và giữ luôn tài nguyên của bạn. `fetch` nhận `signal`; `AbortSignal.timeout(ms)` tạo sẵn một tín hiệu huỷ sau `ms` mili giây. Hết giờ thì `fetch` bị huỷ thật và ném lỗi tên `TimeoutError`.",
          "Nhớ kiểm tra `res.ok`: `fetch` không ném lỗi khi server trả 404 hay 500, nó chỉ ném khi không nhận được phản hồi."
        ],
        code: {
          lang: "javascript",
          file: "fetch-timeout.mjs",
          src: `async function getJson(url, ms) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

try {
  await getJson("https://example.com/khong-co", 3000);
} catch (e) {
  console.log(e.name, e.message); // Error HTTP 404 (hoặc TimeoutError nếu mạng quá chậm)
}`
        }
      }
    ],
    summary: [
      "Promise có 3 trạng thái và chỉ settle một lần; hàm async luôn trả về Promise.",
      "`all` cần tất cả thành công, `allSettled` lấy mọi kết quả, `race` lấy cái settle đầu tiên, `any` lấy cái thành công đầu tiên.",
      "Chạy song song các thao tác độc lập bằng `Promise.all` thay vì await từng cái.",
      "Giới hạn số việc chạy cùng lúc với danh sách lớn; dùng `AbortSignal.timeout` để huỷ lời gọi mạng thật sự."
    ],
    pitfalls: [
      "Dùng `array.forEach(async ...)` rồi nghĩ code chờ xong. Triệu chứng: dòng \"đã gửi xong\" in ra trước khi gửi, và lỗi bên trong làm sập tiến trình. Dùng `for...of` với `await`, hoặc `Promise.all(array.map(...))`.",
      "Viết `return save()` thiếu `await` bên trong `try/catch`. Hàm trả Promise ra ngoài trước khi nó hỏng, nên `catch` không bắt được. Dùng `return await save()` khi muốn bắt lỗi tại chỗ.",
      "Quên `await` trước một hàm async. Triệu chứng: `if (isAdmin(user))` luôn đúng, vì một Promise là truthy.",
      "Dùng `Promise.race` làm giới hạn thời gian rồi tưởng việc kia đã bị huỷ. Nó vẫn chạy ngầm; với `fetch` hãy truyền `AbortSignal.timeout`."
    ],
    quiz: [
      {
        q: "Bạn gửi email, SMS và push cùng lúc, muốn biết kênh nào lỗi mà không dừng các kênh khác. Nên dùng gì?",
        options: ["`Promise.all` kèm một `try/catch` bao ngoài", "`Promise.allSettled` rồi lọc theo `status`", "`Promise.race` rồi gửi lại các kênh còn lại", "`Promise.any` rồi đọc `AggregateError`"],
        answer: 1,
        explain: "`allSettled` chờ tất cả và trả trạng thái từng cái. `all` reject ngay ở lỗi đầu tiên nên bạn không biết hai kênh kia ra sao. `any` chỉ cho lỗi khi mọi kênh đều hỏng, còn `race` chỉ quan tâm kênh xong trước."
      },
      {
        q: "`await a(); await b(); await c();` mất 100 ms, 200 ms và 50 ms. `c` cần kết quả của `a`; `b` không phụ thuộc gì. Viết lại tốt nhất thì mất khoảng bao lâu?",
        options: ["350 ms", "200 ms", "150 ms", "300 ms"],
        answer: 1,
        explain: "Chạy song song hai nhánh: `a` rồi `c` mất 150 ms, và `b` mất 200 ms. Tổng bằng nhánh dài nhất, 200 ms. 150 ms quên mất `b`; 300 ms là khi vẫn để `b` chờ `a`; 350 ms là chạy lần lượt."
      },
      {
        q: "`async function isBlocked(id) {...}` trả `false`. Đoạn `if (isBlocked(user.id)) return 'bị khoá';` cho kết quả gì?",
        options: ["Chạy tiếp như thường, vì hàm trả `false`", "Luôn trả `'bị khoá'`, vì Promise là truthy", "Ném lỗi, vì `if` không nhận được Promise", "Lúc đúng lúc sai, tuỳ tốc độ của database"],
        answer: 1,
        explain: "Thiếu `await` nên điều kiện là một Promise, mà object nào cũng truthy. Mọi người dùng đều bị coi là bị khoá. JavaScript không báo lỗi gì, nên đây là lỗi phải nhìn ra khi đọc code. TypeScript với luật của ESLint bắt được."
      }
    ]
  },

  "p01.m0.t5": {
    videos: [
      { id: "6_JNPmjSevo", title: "Import vs Require: The Biggest JavaScript Divide", channel: "Matt Pocock", lang: "en", minutes: 4, embed: true }
    ],
    sections: [
      {
        h: "Tách code ra nhiều file bằng export và import",
        p: [
          "Mỗi file là một module: biến và hàm khai báo trong file chỉ nhìn thấy trong file đó. Muốn file khác dùng được thì `export`, và bên kia `import`.",
          "Có hai kiểu. Export có tên: một file có bao nhiêu cũng được, bên import phải ghi đúng tên trong `{ }`. Export default: mỗi file một cái, bên import đặt tên gì cũng được. Nên ưu tiên export có tên: gõ sai tên là báo lỗi ngay, và đổi tên trong cả dự án dễ hơn. Tạo hai file dưới đây cạnh nhau rồi chạy `node main.mjs`."
        ],
        code: {
          lang: "javascript",
          file: "price.mjs và main.mjs",
          src: `// ----- price.mjs -----
export const VAT = 0.08;
export function withVat(amount) { return Math.round(amount * (1 + VAT)); }
export default function format(amount) { return amount.toLocaleString("vi-VN") + " đ"; }

// ----- main.mjs -----
import format, { withVat, VAT as thue } from "./price.mjs"; // default đứng ngoài { }, as để đổi tên
import * as price from "./price.mjs";                        // gom mọi thứ vào một object

console.log(format(withVat(100_000))); // 108.000 đ
console.log(thue, price.VAT);          // 0.08 0.08`
        }
      },
      {
        h: "CommonJS và ESM khác nhau ở đâu",
        p: [
          "CommonJS (CJS) là hệ module gốc của Node: `require()` và `module.exports`. `require` chạy đồng bộ, được gọi ở bất cứ đâu, và trả về object `module.exports` (được cache sau lần nạp đầu). Khi bạn destructure `const { count } = require('./x')`, bạn nhận bản sao giá trị tại thời điểm đó; module gốc gán lại biến sau này thì bạn không thấy.",
          "ES Modules (ESM) là chuẩn chính thức của ngôn ngữ: `import`/`export`. Import được phân tích tĩnh trước khi code chạy, nên công cụ biết chính xác bạn dùng gì. Binding là live: nếu module gốc cập nhật biến export, bên import thấy giá trị mới. ESM hỗ trợ top-level `await` và luôn chạy strict mode."
        ],
        list: [
          "Node coi file là ESM khi có đuôi `.mjs`, hoặc đuôi `.js` và `package.json` có `\"type\": \"module\"`.",
          "Trong ESM không có `__dirname`; dùng `import.meta.dirname` (Node 20.11+) hoặc `import.meta.url`.",
          "Trong ESM, đường dẫn import tương đối phải có đuôi file, ví dụ `./user.js`. Tên không có `./` như `zod` là gói trong `node_modules`, còn `node:fs` là module có sẵn của Node.",
          "Node hiện đại (20.19+, 22.12+ và các bản mới hơn) cho phép `require()` một module ESM đồng bộ mà không cần cờ, miễn module đó (và các module nó import) không dùng top-level await."
        ]
      },
      {
        h: "Import động",
        p: [
          "`import()` là một biểu thức trả về Promise, dùng được cả trong CJS lẫn ESM. Nó nạp module khi thật sự cần. Ví dụ chỉ nạp phần nén file khi người dùng bấm xuất báo cáo, nhờ vậy chương trình khởi động nhanh hơn. Nó cũng là cách CJS nạp một module ESM có top-level await."
        ],
        code: {
          lang: "javascript",
          file: "report.mjs",
          src: `import { readFile, writeFile } from "node:fs/promises";

async function exportReport(rows, zip) {
  const csv = rows.map((r) => r.join(",")).join("\\n");
  if (!zip) return Buffer.from(csv);
  const { gzipSync } = await import("node:zlib"); // chỉ nạp khi cần nén
  return gzipSync(csv);
}

const rows = [["id", "total"], ["a", 120], ["b", 80]];
await writeFile("report.csv", await exportReport(rows, false));
console.log(await readFile("report.csv", "utf8"));       // id,total ... b,80
console.log((await exportReport(rows, true)).length > 0); // true

console.log(import.meta.dirname);  // thư mục chứa file này, thay cho __dirname`
        }
      },
      {
        h: "Ghi đuôi .js hay .ts khi viết TypeScript?",
        p: [
          "Câu này làm nhiều người mất cả buổi. Node không tự đổi đuôi: import ghi gì thì nó tìm đúng file đó. Nên đuôi đúng phụ thuộc vào file nào thật sự được chạy.",
          "Quy ước của khóa: dự án build rồi mới chạy (mọi dự án NestJS từ chương 03) ghi đuôi `.js`, vì lúc chạy trong `dist` chỉ có file `.js`. Dự án chạy thẳng `node src/main.ts` như ở chương này ghi đuôi `.ts`, và bật `rewriteRelativeImportExtensions` trong tsconfig để `tsc` đổi thành `.js` khi build. Đừng trộn hai cách trong một dự án."
        ],
        code: {
          lang: "text",
          file: "ERR_MODULE_NOT_FOUND và cách đọc",
          src: `src/main.ts:  import { formatDate } from "./date.js";   // trong src chỉ có date.ts

$ node src/main.ts
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/app/src/date.js' imported from /app/src/main.ts

Đọc: Node tìm đúng file src/date.js và không thấy.
Sửa: ghi "./date.ts" (chạy thẳng), hoặc build bằng tsc rồi chạy node dist/main.js.`
        }
      },
      {
        h: "Tree-shaking",
        p: [
          "Bundler là công cụ gộp nhiều file thành ít file để trình duyệt tải (Vite, esbuild, webpack). Tree-shaking là việc bundler loại bỏ code được export nhưng không ai import. Nó chỉ hoạt động tốt với ESM vì import/export là tĩnh, bundler biết chắc phần nào không dùng. Với CJS, `require` có thể nằm trong `if` hoặc nhận tên động, nên bundler thường phải giữ lại toàn bộ.",
          "Ở frontend, tree-shaking giảm trực tiếp số KB người dùng phải tải (chương 02 dùng Vite sẽ gặp lại). Ở backend bạn ít đóng gói kiểu này hơn. Để nó hiệu quả: dùng export có tên, và đừng để file tự làm gì đó (ghi file, mở kết nối) ngay khi được import."
        ]
      }
    ],
    summary: [
      "CJS dùng `require` đồng bộ, động; ESM dùng `import`/`export` tĩnh, có live binding và top-level await.",
      "Dự án Node mới nên dùng ESM với `\"type\": \"module\"` và import có đuôi file.",
      "`import()` nạp module theo yêu cầu, giảm thời gian khởi động.",
      "Tree-shaking dựa vào tính tĩnh của ESM và việc module không có side effect."
    ],
    pitfalls: [
      "Viết `import x from './x'` thiếu đuôi trong ESM của Node, gặp `ERR_MODULE_NOT_FOUND`. Ghi đúng đuôi của file sẽ được chạy: `.js` nếu build trước, `.ts` nếu chạy thẳng.",
      "Dùng `__dirname` hoặc `require` trong ESM: `ReferenceError: require is not defined in ES module scope`. Thay bằng `import.meta.dirname` và `import`.",
      "Import default một module chỉ có export có tên: `SyntaxError: The requested module './x.js' does not provide an export named 'default'`. Thêm `{ }` quanh tên.",
      "Đọc file mẫu bằng đường dẫn cạnh file code rồi build bằng `tsc`. `tsc` chỉ chép kết quả biên dịch, không chép file `.csv`, `.sql`, nên bản trong `dist` báo ENOENT. Thêm bước copy vào script build."
    ],
    quiz: [
      {
        q: "Một thư viện viết bằng CommonJS khiến bundler giữ lại cả những hàm không dùng tới. Lý do là gì?",
        options: ["`require` chạy đồng bộ nên bundler không đủ thời gian phân tích", "`require` gọi được với tên động, nên không biết chắc cái gì thừa", "CommonJS không cho một file export nhiều hàm cùng lúc", "CommonJS lưu mọi module vào cache nên không xoá được"],
        answer: 1,
        explain: "Bundler chỉ dám bỏ code khi biết chắc không ai dùng. `import`/`export` là tĩnh nên biết được trước khi chạy; `require` có thể nằm trong `if` hoặc nhận tên tính lúc chạy. Chuyện đồng bộ và cache là đúng về CommonJS nhưng không phải lý do."
      },
      {
        q: "Bạn chạy `node server.js`, trong file có `import express from 'express'`, và gặp lỗi `Cannot use import statement outside a module` trên một máy Node đời cũ. Sửa gọn nhất là gì?",
        options: ["Đổi mọi `import` trong file thành `await import()`", "Thêm `\"type\": \"module\"` vào package.json", "Thêm dòng `'use strict'` vào đầu mỗi file", "Chạy lại bằng `node --watch server.js`"],
        answer: 1,
        explain: "Với đuôi `.js`, Node dựa vào trường `type` của package.json gần nhất. Thiếu trường này thì Node cũ coi là CommonJS; Node 22.7+ có tự đoán theo cú pháp, nhưng vẫn nên khai báo rõ. `'use strict'` không đổi hệ module, còn `await import()` ở cấp ngoài cùng cũng cần ESM."
      },
      {
        q: "Thư viện xuất PDF mất 800 ms để nạp, mà chỉ 1% lượt dùng cần tới. Đặt `await import('./pdf.js')` trong hàm xuất PDF thì được gì?",
        options: ["Khởi động nhanh hơn, và lần xuất đầu tiên chậm thêm", "Phần PDF chạy trên luồng riêng, không chặn việc khác", "Lỗi trong `pdf.js` không bao giờ làm sập tiến trình", "Mỗi lần xuất đều nạp lại, nên luôn dùng bản mới nhất"],
        answer: 0,
        explain: "Import động dời 800 ms từ lúc khởi động sang lần đầu tiên cần tới. Những lần sau lấy từ cache trong bộ nhớ nên không nạp lại. Nó không tạo luồng mới và không ngăn được lỗi."
      }
    ]
  },

  "p01.m0.t6": {
    videos: [
      { id: "VBPOEzaIM_Y", title: "Top 6 JavaScript Array Methods mà bạn nên biết (2022)", channel: "Holetex", lang: "vi", minutes: 25, embed: true }
    ],
    sections: [
      {
        h: "Vì sao tránh mutate state",
        p: [
          "Mutate nghĩa là sửa trực tiếp object hoặc mảng đang có, ví dụ `arr.push(x)` hay `user.role = 'admin'`. Vì object được truyền theo tham chiếu, mọi nơi đang giữ tham chiếu đó đều thấy thay đổi, kể cả nơi bạn không ngờ tới.",
          "Code bất biến (immutable) tạo object mới thay vì sửa object cũ. Lợi ích: hàm dễ đoán và dễ test, muốn biết có thay đổi không chỉ cần so `===`. React (chương 02) dựa hoàn toàn vào quy ước này."
        ]
      },
      {
        h: "Cần gì thì dùng gì",
        p: [
          "Ở phần nhập môn bạn đã tự viết `filter` và `find` bằng vòng lặp. Từ đây dùng hàm có sẵn: người đọc thấy tên hàm là biết ý định. Các hàm dưới đây không đổi mảng gốc.",
          "Cẩn thận: `sort`, `reverse`, `splice` mutate mảng gốc. Từ ES2023 đã có bản bất biến tương ứng là `toSorted`, `toReversed`, `toSpliced` và `with(index, value)`, dùng được trên Node 20+."
        ],
        code: {
          lang: "javascript",
          file: "orders.mjs",
          src: `const orders = [
  { id: "a", customer: "An", status: "paid", total: 120, tags: ["gấp"] },
  { id: "b", customer: "Bình", status: "pending", total: 80, tags: [] },
  { id: "c", customer: "An", status: "paid", total: 50, tags: ["quà", "gấp"] },
];

const paid = orders.filter((o) => o.status === "paid");
console.log(paid.reduce((sum, o) => sum + o.total, 0));    // 170
console.log(orders.find((o) => o.id === "x"));             // undefined
console.log(orders.some((o) => o.total > 100), orders.every((o) => o.total > 100)); // true false
console.log([...new Set(orders.flatMap((o) => o.tags))]);  // [ 'gấp', 'quà' ]

const byTotal = orders.toSorted((a, b) => b.total - a.total); // không đổi orders
const updated = orders.map((o) => (o.id === "b" ? { ...o, status: "paid" } : o));
console.log(byTotal[0].id, updated[1].status, orders[1].status); // a paid pending

const user = { id: 1, email: "an@x.vn", passwordHash: "$argon2..." };
const { passwordHash, ...safe } = user;
console.log(safe);                                         // { id: 1, email: 'an@x.vn' }

const prices = { ao: 100, quan: 200 };
console.log(Object.fromEntries(Object.entries(prices).map(([k, v]) => [k, v * 2]))); // { ao: 200, quan: 400 }`
        },
        list: [
          "Biến đổi từng phần tử: `map`. Giữ phần tử thoả điều kiện: `filter`. Vừa đổi vừa trải phẳng: `flatMap`.",
          "Lấy phần tử đầu tiên thoả điều kiện: `find` (không có thì `undefined`). Có ít nhất một: `some`. Tất cả đều thoả: `every`.",
          "Gộp cả mảng thành một giá trị: `reduce`. Nếu thân `reduce` dài quá hai dòng, viết `for...of` cho dễ đọc.",
          "Duyệt object: `Object.entries(o)` ra mảng cặp `[khoá, giá trị]`; `Object.fromEntries` làm ngược lại.",
          "Bỏ một trường khỏi object: `const { passwordHash, ...safe } = user`. `safe` là object mới gồm mọi trường còn lại."
        ]
      },
      {
        h: "Spread là sao chép nông, structuredClone là sao chép sâu",
        p: [
          "Spread `{ ...obj }` và `[...arr]` chỉ sao chép một tầng. Các object lồng bên trong vẫn là tham chiếu chung. Muốn cập nhật object lồng một cách bất biến, bạn phải spread từng tầng bị thay đổi.",
          "`structuredClone(value)` (có sẵn từ Node 17) tạo bản sao sâu, hỗ trợ `Date`, `Map`, `Set` và tham chiếu vòng. Nó không sao chép được function và class instance sẽ mất prototype. Cách cũ `JSON.parse(JSON.stringify(x))` làm mất `Date`, `undefined` và `Map`, nên hãy tránh."
        ],
        code: {
          lang: "javascript",
          file: "clone.mjs",
          src: `const state = { user: { name: "An", tags: ["admin"] }, at: new Date() };

const shallow = { ...state };
shallow.user.name = "Bình";
console.log(state.user.name); // "Bình": object lồng bị chia sẻ

const next = { ...state, user: { ...state.user, name: "Chi" } }; // spread từng tầng
const deep = structuredClone(state);
deep.user.tags.push("editor");
console.log(state.user.tags, deep.at instanceof Date); // ["admin"] true`
        }
      }
    ],
    summary: [
      "Mutate object dùng chung gây bug khó tìm; ưu tiên tạo object mới.",
      "`map`, `filter`, `reduce`, `toSorted` không đổi mảng gốc; `sort`, `splice`, `push` thì có.",
      "Spread chỉ sao chép nông; object lồng cần spread từng tầng.",
      "`structuredClone` sao chép sâu và giữ được Date, Map, Set."
    ],
    pitfalls: [
      "Gọi `arr.sort()` trên mảng nhận từ tham số. Triệu chứng: danh sách ở màn hình khác tự đổi thứ tự. Dùng `toSorted()`.",
      "Tưởng `{ ...obj }` là sao chép sâu rồi sửa object lồng. Bản gốc đổi theo, thường lộ ra ở lần chạy thứ hai. Spread từng tầng hoặc `structuredClone`.",
      "`find` không thấy trả `undefined`, rồi đọc thuộc tính ngay sau đó: `Cannot read properties of undefined`. Kiểm tra trước khi dùng.",
      "`reduce` không có giá trị khởi đầu trên mảng rỗng: `TypeError: Reduce of empty array with no initial value`. Luôn truyền tham số thứ hai."
    ],
    quiz: [
      {
        q: "Hàm `latest(orders)` trả `orders.sort((a, b) => b.at - a.at)[0]`. Kết quả đúng, nhưng màn hình danh sách đơn bị đảo lộn. Vì sao?",
        options: ["`sort` trả mảng mới, nên màn hình đọc nhầm bản cũ", "`sort` sắp xếp ngay trên mảng được truyền vào", "`[0]` lấy phần tử ra khỏi mảng ban đầu", "Hàm so sánh trả số âm nên mảng bị đảo ngược"],
        answer: 1,
        explain: "`sort` đổi thẳng mảng gốc, mà màn hình đang giữ tham chiếu tới chính mảng đó. Dùng `toSorted` thì hết. `[0]` chỉ đọc, không lấy ra; đó là việc của `shift`."
      },
      {
        q: "Sau `const b = { ...a }`, bạn chạy `b.address.city = 'Huế'` và `b.name = 'Bình'`. `a` thay đổi thế nào?",
        options: ["Không đổi gì, vì spread đã tạo object mới hoàn toàn", "Chỉ `a.address.city` đổi, `a.name` giữ nguyên", "Cả `a.name` và `a.address.city` đều đổi theo `b`", "Chỉ `a.name` đổi, vì nó nằm ở tầng ngoài cùng"],
        answer: 1,
        explain: "Spread sao chép một tầng. `name` là chuỗi nên `b` có bản riêng; `address` là object nên cả hai cùng trỏ vào một chỗ. Cần `structuredClone` hoặc spread cả tầng `address`."
      },
      {
        q: "Bạn sao chép `{ at: new Date(), tags: new Set(['a']) }` bằng `JSON.parse(JSON.stringify(x))`. Nhận được gì?",
        options: ["Bản sao đầy đủ, giống hệt `structuredClone`", "`at` thành chuỗi, `tags` thành object rỗng", "`at` vẫn là Date, chỉ `tags` thành mảng", "Ném `TypeError` vì JSON không nhận `Set`"],
        answer: 1,
        explain: "JSON không có kiểu Date và Set: Date thành chuỗi ISO, Set thành `{}`. Không có lỗi nào nên rất dễ bỏ sót, chỉ hỏng khi gọi `at.getTime()`. `structuredClone` giữ được cả hai."
      }
    ]
  },

  "p01.m0.t7": {
    videos: [
      { id: "oYbldfGTJ1o", title: "Hướng dẫn sử dụng debugger, fix bug Siêu Nhanh Siêu Hiệu Quả (Có demo)", channel: "Phạm Huy Hoàng", lang: "vi", minutes: 9, embed: true },
      { id: "2oFKNL7vYV8", title: "Getting started with Node.js debugging in VS Code", channel: "Visual Studio Code", lang: "en", minutes: 8, embed: true }
    ],
    sections: [
      {
        h: "Debug là kỹ năng, không phải may mắn",
        p: [
          "Người mới thường sửa lỗi bằng cách đoán rồi thử. Cách nhanh hơn là thu hẹp dần: mỗi lần kiểm tra loại bỏ được một nửa khả năng.",
          "Quy trình: (1) tái hiện được lỗi, (2) đọc kỹ thông báo và stack trace, (3) thu hẹp bằng breakpoint hoặc log, (4) sửa đúng một chỗ, (5) viết test để lỗi không quay lại. Bỏ bước 1 thì bạn không bao giờ biết mình đã sửa xong hay chưa.",
          "Chép chương trình dưới đây vào `ship.mjs` rồi chạy. Nó in được một dòng rồi hỏng. Hai phần sau sẽ lần ra vì sao."
        ],
        code: {
          lang: "javascript",
          file: "ship.mjs",
          src: `const customers = [
  { id: "c1", name: "An", address: { city: "Huế" } },
  { id: "c2", name: "Bình" },
];
const orders = [
  { id: "o1", customerId: "c1", weight: 2 },
  { id: "o2", customerId: "c2", weight: 1 },
  { id: "o3", customerId: "c1", weight: 5 },
];

function findAddress(customerId) {
  const c = customers.find((x) => x.id === customerId);
  return c.address ?? null;
}

function zoneOf(address) {
  return address.city === "Huế" ? "gần" : "xa";
}

function shippingFee(order) {
  const address = findAddress(order.customerId);
  const base = zoneOf(address) === "gần" ? 15_000 : 30_000;
  return base + order.weight * 5_000;
}

for (const o of orders) console.log(o.id, shippingFee(o));`
        }
      },
      {
        h: "Đọc stack trace: chỗ nổ và chỗ sinh ra lỗi",
        p: [
          "Stack trace liệt kê chuỗi hàm đang được gọi lúc lỗi xảy ra. Dòng trên cùng là nơi lỗi nổ, dòng dưới là nơi gọi nó. Đọc tên lỗi và thông báo trước, rồi tìm dòng đầu tiên thuộc code của bạn, bỏ qua `node:internal` và `node_modules`.",
          "Ở đây lỗi nổ tại `zoneOf`, nhưng `zoneOf` không sai: nó nhận phải `null`. Câu cần hỏi là `null` từ đâu ra. Đi ngược xuống `shippingFee`, thấy `address` lấy từ `findAddress`, và `findAddress` trả `null` khi khách chưa có địa chỉ. Đó mới là chỗ phải quyết định: báo lỗi rõ ràng cho đơn này, hay tính phí mặc định.",
          "Thêm `if (!address) return \"xa\"` vào `zoneOf` làm lỗi biến mất nhưng tính tiền sai trong im lặng. Sửa ở chỗ nổ mà không hiểu nguyên nhân là cách một lỗi nhỏ thành lỗi mất tiền."
        ],
        code: {
          lang: "text",
          file: "stack trace (rút gọn đường dẫn)",
          src: `o1 25000
ship.mjs:17
  return address.city === "Huế" ? "gần" : "xa";
                 ^
TypeError: Cannot read properties of null (reading 'city')
    at zoneOf (ship.mjs:17:18)          <- nơi nổ
    at shippingFee (ship.mjs:22:16)     <- nơi truyền null vào
    at ship.mjs:26:43
    at ModuleJob.run (node:internal/modules/esm/module_job:439:25)   <- của Node, bỏ qua`
        }
      },
      {
        h: "Dùng debugger thay vì console.log tràn lan",
        p: [
          "Breakpoint dừng chương trình tại một dòng để xem giá trị mọi biến, rồi chạy từng bước. Trong VS Code: mở `ship.mjs`, bấm vào lề trái cạnh số dòng 21 để đặt chấm đỏ, mở lệnh \"JavaScript Debug Terminal\" (Ctrl+Shift+P rồi gõ tên đó), chạy `node ship.mjs`. Chương trình dừng ở mỗi đơn hàng; khung bên trái cho thấy `order`, bấm F10 để chạy một dòng và xem `address` nhận giá trị gì.",
          "Lỗi chỉ xảy ra ở một phần tử giữa hàng nghìn? Bấm chuột phải vào chấm đỏ, chọn điều kiện, gõ `order.id === \"o2\"`. Chương trình chỉ dừng khi tới đúng đơn đó.",
          "Không có VS Code thì dùng `node --inspect-brk`: Node mở cổng debug ở 127.0.0.1:9229 và dừng ngay dòng đầu; mở `chrome://inspect` trong Chrome để gắn vào. Không bao giờ mở cổng này ra địa chỉ công khai (`--inspect=0.0.0.0`), vì ai kết nối được cũng chạy được code tuỳ ý trên máy bạn.",
          "Chạy thẳng file `.ts` bằng Node thì số dòng đã đúng sẵn, không cần cờ nào."
        ],
        code: {
          lang: "bash",
          file: "terminal",
          src: `# Dừng ở dòng đầu, gắn Chrome DevTools qua chrome://inspect
node --inspect-brk ship.mjs

# In stack trace đầy đủ hơn khi 10 dòng mặc định chưa đủ
node --stack-trace-limit=50 ship.mjs

# Code TypeScript đã build bằng tsc (cần "sourceMap": true trong tsconfig):
# cờ này đổi số dòng trong dist/*.js về đúng dòng của file .ts
node --enable-source-maps dist/main.js`
        }
      },
      {
        h: "Chiến thuật khi bế tắc",
        p: [
          "Thu nhỏ bài toán: bỏ bớt code và dữ liệu cho tới khi còn đoạn ngắn nhất vẫn gây lỗi. Với `ship.mjs`, chỉ cần một khách và một đơn. Nếu lỗi mới xuất hiện sau một loạt commit, dùng `git bisect` (chương 00, phần Git) để tìm commit gây lỗi bằng cách chia đôi.",
          "Khi hỏi người khác hoặc tra cứu, hãy đưa thông báo lỗi nguyên văn, phiên bản công cụ, đoạn code tối thiểu tái hiện lỗi và những gì bạn đã thử. Câu hỏi rõ ràng thường tự dẫn bạn tới lời giải."
        ]
      }
    ],
    summary: [
      "Tái hiện được lỗi trước, rồi mới sửa.",
      "Trong stack trace, dòng đầu tiên thuộc code của bạn là nơi nổ; nguyên nhân thường nằm ở hàm đã tạo ra giá trị xấu trước đó.",
      "Dùng breakpoint (có điều kiện nếu dữ liệu nhiều) để xem giá trị thay vì đoán.",
      "`--enable-source-maps` cần cho code TypeScript đã build; chạy thẳng `.ts` thì không.",
      "Viết test cho lỗi vừa sửa để nó không quay lại."
    ],
    pitfalls: [
      "Thêm `?.` hoặc `if` ở chỗ nổ cho hết lỗi. Triệu chứng về sau: số liệu sai mà không có lỗi nào. Tìm xem giá trị xấu sinh ra ở đâu.",
      "Sửa ba chỗ cùng lúc. Hết lỗi nhưng không biết chỗ nào có tác dụng, và hai chỗ kia thành rác hoặc lỗi mới.",
      "Chỉ đọc dòng cuối của stack trace, vốn là code nội bộ của Node hoặc thư viện.",
      "Mở cổng debug `--inspect=0.0.0.0` trên server. Bất kỳ ai tới được cổng đó đều chiếm được máy."
    ],
    quiz: [
      {
        q: "Stack trace có dòng trên cùng trong `node_modules/pg/client.js`, dòng thứ hai trong `src/orders/repo.js`, dòng thứ ba trong `src/main.js`. Bắt đầu xem từ đâu?",
        options: ["`node_modules/pg/client.js`, vì lỗi nổ ở đó", "`src/orders/repo.js`, xem đã truyền gì vào thư viện", "`src/main.js`, vì đó là nơi chương trình bắt đầu", "Cài lại gói `pg`, vì lỗi nằm trong thư viện"],
        answer: 1,
        explain: "Dòng đầu tiên thuộc code của bạn cho biết bạn đã đưa gì cho thư viện. Thư viện nhiều người dùng hiếm khi sai; nó nổ vì nhận giá trị lạ. `main.js` cách chỗ hỏng xa hơn, chỉ xem khi `repo.js` cũng chỉ chuyển tiếp giá trị."
      },
      {
        q: "Lỗi `Cannot read properties of null (reading 'city')` nổ trong `zoneOf`. Đồng nghiệp sửa thành `address?.city` và lỗi hết. Rủi ro lớn nhất là gì?",
        options: ["`?.` làm hàm chạy chậm hơn khi có nhiều đơn hàng", "Đơn thiếu địa chỉ bị tính phí sai mà không ai biết", "`?.` không dùng được với giá trị `null`, chỉ `undefined`", "Lỗi sẽ nổ lại ở `zoneOf` vào lần chạy tiếp theo"],
        answer: 1,
        explain: "`address?.city` cho `undefined`, so với `'Huế'` là sai nên đơn bị tính phí vùng xa. Chương trình im lặng và số tiền sai. `?.` nhận cả `null` lẫn `undefined`, nên đúng là lỗi sẽ không nổ lại, và đó chính là vấn đề."
      },
      {
        q: "Lỗi mới xuất hiện sau 40 commit và bạn không biết commit nào gây ra. Bạn có một lệnh test tái hiện được lỗi. Cách nhanh nhất là gì?",
        options: ["Revert lần lượt từng commit, bắt đầu từ mới nhất", "Đọc diff của cả 40 commit rồi khoanh vùng nghi vấn", "Chạy `git bisect` với lệnh test đó, khoảng 6 lần thử", "Tạo nhánh mới từ bản cũ rồi viết lại tính năng"],
        answer: 2,
        explain: "Mỗi lần thử loại một nửa số commit: 40, 20, 10, 5, 3, 2, 1. Khoảng 6 lần là xong, và `git bisect run` tự chạy test giúp bạn. Revert từng cái có thể mất tới 40 lần; đọc diff dễ bỏ sót vì lỗi thường nằm ở chỗ trông vô hại."
      }
    ]
  },

  "p01.m0.t8": {
    sections: [
      {
        h: "package.json: giấy khai sinh của dự án",
        p: [
          "Tới giờ bạn chạy từng file lẻ. Một dự án thật cần ba thứ: danh sách thư viện của người khác mà bạn dùng, phiên bản chính xác của chúng, và các lệnh để chạy, build, test. Cả ba nằm trong `package.json`.",
          "`npm` là công cụ đi kèm Node để tải thư viện từ npmjs.com. Làm theo các lệnh dưới đây trong một thư mục trống. `npm init -y` tạo `package.json` mặc định; bản npm mới ghi `\"type\": \"commonjs\"`, nên ta đổi sang `module` để dùng `import`."
        ],
        code: {
          lang: "bash",
          file: "terminal",
          src: `mkdir shop-tools && cd shop-tools
npm init -y
npm pkg set type=module          # dùng import/export trong file .js và .ts

npm i zod                        # thư viện cần khi chạy   -> dependencies
npm i -D typescript@~6.0.2 @types/node@24   # chỉ cần lúc viết code -> devDependencies

ls                               # node_modules  package.json  package-lock.json`
        }
      },
      {
        h: "dependencies, devDependencies và lockfile",
        p: [
          "`dependencies` là thứ chương trình cần lúc chạy. `devDependencies` (cờ `-D`) là công cụ cho người viết code: TypeScript, công cụ test. Khi đưa lên server, `npm ci --omit=dev` bỏ qua nhóm thứ hai nên thư mục nhỏ hơn và ít thứ để bị tấn công hơn.",
          "`package.json` ghi khoảng phiên bản chấp nhận được, ví dụ `^4.1.0`. `package-lock.json` ghi chính xác bản nào đã cài. Commit cả hai file vào Git; không commit `node_modules`. Máy khác và CI cài bằng `npm ci`: nó làm đúng theo lockfile và báo lỗi nếu hai file lệch nhau."
        ],
        list: [
          "`^4.1.0`: nhận mọi bản 4.x từ 4.1.0 trở lên. `~6.0.2`: chỉ nhận 6.0.x từ 6.0.2. `6.0.2`: đúng bản đó.",
          "`npm i tên-gói`: cài và ghi vào package.json. `npm uninstall tên-gói`: gỡ.",
          "`npm outdated`: xem gói nào có bản mới. `npm audit`: xem gói nào có lỗ hổng đã biết.",
          "Trước khi cài một gói lạ, xem tên có đúng từng chữ không, số lượt tải mỗi tuần và lần cập nhật gần nhất. Gói giả tên gần giống gói nổi tiếng là cách tấn công có thật."
        ]
      },
      {
        h: "scripts và npx: đặt tên cho lệnh",
        p: [
          "Mục `scripts` đặt tên ngắn cho lệnh dài. `npm run typecheck` chạy lệnh tương ứng. Người mới vào dự án chỉ cần đọc mục này là biết chạy gì. Riêng `test` và `start` gọi được bằng `npm test`, `npm start`.",
          "Trong `scripts`, tên công cụ đã cài trong dự án (như `tsc`) dùng được ngay. Ở terminal thì không, bạn phải gọi qua `npx`: `npx tsc --version`. `npx` tìm trong `node_modules` của dự án trước; không có thì hỏi để tải về chạy một lần."
        ],
        code: {
          lang: "json",
          file: "package.json",
          src: `{
  "name": "shop-tools",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node src/main.ts",
    "typecheck": "tsc --noEmit",
    "build": "tsc"
  },
  "dependencies": { "zod": "^4.1.0" },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "typescript": "~6.0.2"
  }
}`
        }
      },
      {
        h: "Chạy file TypeScript đầu tiên",
        p: [
          "TypeScript là JavaScript có ghi thêm kiểu dữ liệu. Phần sau dạy kỹ; ở đây chỉ cần chạy được. Node 24 chạy thẳng file `.ts`: nó xoá phần ghi kiểu rồi chạy phần còn lại, không kiểm tra kiểu đúng hay sai. Việc kiểm tra là của `tsc`.",
          "Tạo `src/main.ts` như dưới, chạy `npm start`, rồi `npx tsc --noEmit --types node --strict src/main.ts`. Sau đó sửa `\"3\"` thay cho `3` ở lời gọi: `npm start` vẫn chạy, chỉ `tsc` báo lỗi. Nhớ điều này: chạy được không có nghĩa là kiểu đúng."
        ],
        code: {
          lang: "typescript",
          file: "src/main.ts",
          src: `function lineTotal(price: number, qty: number): number {
  return price * qty;
}

console.log(lineTotal(25_000, 3)); // 75000

// Đổi thành lineTotal(25_000, "3"):
//   node src/main.ts  -> vẫn in 75000, vì "3" được tự đổi sang số
//   npx tsc ...       -> error TS2345: Argument of type 'string' is not
//                        assignable to parameter of type 'number'.`
        }
      }
    ],
    summary: [
      "`package.json` khai báo thư viện, khoảng phiên bản và các lệnh; `package-lock.json` ghi bản chính xác đã cài.",
      "Thứ cần khi chạy vào `dependencies`; công cụ lúc viết code vào `devDependencies` (`npm i -D`).",
      "Máy khác và CI cài bằng `npm ci`, không phải `npm install`.",
      "`npm run tên` chạy script; `npx tên` chạy công cụ đã cài trong dự án.",
      "`node file.ts` chạy được TypeScript nhưng không kiểm tra kiểu; `tsc --noEmit` mới kiểm tra."
    ],
    pitfalls: [
      "Commit `node_modules`. Kho Git phình hàng trăm MB và hỏng trên hệ điều hành khác. Thêm `node_modules/` vào `.gitignore` từ đầu.",
      "Không commit `package-lock.json`. Triệu chứng: máy bạn chạy tốt, máy khác hỏng, vì cài ra bản thư viện khác.",
      "Cài thư viện cần lúc chạy bằng `-D`. Chạy tốt ở máy bạn, lên server báo `ERR_MODULE_NOT_FOUND` vì server bỏ qua devDependencies.",
      "Gõ `tsc` ở terminal rồi gặp \"command not found\". Công cụ nằm trong `node_modules/.bin`; gọi bằng `npx tsc` hoặc qua `npm run`.",
      "Tin `node src/main.ts` chạy được là code đúng kiểu. Node chỉ xoá phần ghi kiểu; thêm `npm run typecheck` vào thói quen trước khi commit."
    ],
    quiz: [
      {
        q: "Đồng nghiệp kéo code về, chạy `npm install` và API hỏng, dù máy bạn vẫn chạy tốt cùng commit đó. Kho không có `package-lock.json`. Giải thích hợp lý nhất?",
        options: ["Máy kia cài ra bản thư viện mới hơn trong khoảng cho phép", "`npm install` không đọc `package.json` khi thiếu lockfile", "Thiếu lockfile thì devDependencies không được cài", "Node trên máy kia không chạy được code không có lockfile"],
        answer: 0,
        explain: "`^4.1.0` cho phép mọi bản 4.x, nên hai lần cài cách nhau vài tuần ra hai bản khác nhau. Lockfile khoá đúng bản. `npm install` vẫn đọc `package.json` và vẫn cài devDependencies khi thiếu lockfile."
      },
      {
        q: "Trên server bạn chạy `npm ci --omit=dev` rồi `node dist/main.js`, và gặp `Cannot find package 'zod'`. Ở máy bạn thì chạy được. Vì sao?",
        options: ["`npm ci` xoá `zod` vì nó không có trong lockfile", "`zod` được cài bằng `-D` nên bị bỏ qua trên server", "`dist/main.js` cần build lại trên chính server đó", "`zod` chỉ dùng được khi chạy file `.ts`, không phải `.js`"],
        answer: 1,
        explain: "`--omit=dev` bỏ mọi thứ trong devDependencies. `zod` kiểm tra dữ liệu lúc chạy nên phải ở `dependencies`. Nếu lockfile thiếu gói thì `npm ci` báo lỗi ngay lúc cài, không đợi tới lúc chạy."
      },
      {
        q: "`node src/main.ts` in kết quả bình thường nhưng `npm run typecheck` báo lỗi TS2345. Bạn nên hiểu thế nào?",
        options: ["`tsc` cấu hình sai, vì chương trình chạy đúng là đủ", "Node không kiểm tra kiểu, lỗi này có thể nổ với dữ liệu khác", "Phải build ra `dist` rồi chạy thì lỗi kiểu mới biến mất", "Hai lệnh dùng hai bản TypeScript nên kết quả khác nhau"],
        answer: 1,
        explain: "Node chỉ xoá phần ghi kiểu. Hôm nay `\"3\"` nhân được vì JavaScript tự đổi, ngày mai có chỗ cộng thì ra chuỗi ghép. Build ra `dist` không làm kiểu đúng lên. Lỗi kiểu là lời báo trước, sửa ngay rẻ hơn nhiều."
      }
    ]
  },

  "p01.m0.t9": {
    sections: [
      {
        h: "throw và Error: báo hỏng cho người gọi",
        p: [
          "Khi một hàm không làm được việc nó hứa, có hai cách báo: trả về giá trị đặc biệt (`null`, `false`) hoặc ném lỗi bằng `throw`. Giá trị đặc biệt dễ bị quên kiểm tra. Lỗi được ném thì không quên được: chương trình dừng hàm hiện tại, đi ngược lên từng hàm gọi cho tới khi gặp `catch`, không ai bắt thì tiến trình thoát.",
          "Luôn ném một `Error`, đừng ném chuỗi. `Error` có `message` cho người đọc và `stack` cho biết lỗi sinh ra ở dòng nào. Khối `finally` chạy dù thành công hay lỗi, hợp để dọn dẹp như đóng file hay trả kết nối."
        ],
        code: {
          lang: "javascript",
          file: "throw.mjs",
          src: `function parseQty(text) {
  const n = Number(text);
  if (!Number.isInteger(n) || n < 1) throw new Error(\`Số lượng không hợp lệ: "\${text}"\`);
  return n;
}

function readLine(text) {
  try {
    return parseQty(text);
  } finally {
    console.log("đã xử lý dòng", text);   // chạy trong cả hai trường hợp
  }
}

console.log(readLine("3"));               // đã xử lý dòng 3   rồi   3
try {
  readLine("ba");                         // đã xử lý dòng ba
} catch (e) {
  console.log(e.message);                 // Số lượng không hợp lệ: "ba"
  console.log(e.stack.split("\\n")[1]);    //     at parseQty (.../throw.mjs:3:...)
}`
        }
      },
      {
        h: "Lớp lỗi riêng: để code phân biệt được các loại hỏng",
        p: [
          "Người gọi thường cần xử lý khác nhau: không tìm thấy đơn thì hiện \"không có đơn này\", database chết thì báo \"thử lại sau\" và gọi người trực. Phân biệt bằng cách so chuỗi `message` rất mong manh, vì ai đó sửa một chữ trong câu thông báo là hỏng.",
          "Tạo lớp con của `Error` và gắn thêm `code` cố định. `instanceof` hoặc `err.code` cho biết loại lỗi. Từ chương 03, API của bạn sẽ dựa vào đúng thứ này để chọn mã trạng thái trả về."
        ],
        code: {
          lang: "javascript",
          file: "app-error.mjs",
          src: `class AppError extends Error {
  constructor(code, message, options) {
    super(message, options);
    this.name = new.target.name;   // tên lớp thật, để log ghi đúng
    this.code = code;
  }
}
class NotFoundError extends AppError {
  constructor(what, id) { super("NOT_FOUND", \`Không tìm thấy \${what} \${id}\`); }
}

const orders = new Map([["o1", { id: "o1", total: 120_000 }]]);
function getOrder(id) {
  const order = orders.get(id);
  if (!order) throw new NotFoundError("đơn hàng", id);
  return order;
}

for (const id of ["o1", "o9"]) {
  try {
    console.log(getOrder(id).total);                       // 120000
  } catch (e) {
    if (!(e instanceof NotFoundError)) throw e;            // không phải loại mình biết: để đi tiếp
    console.log(e.name, e.code, e.message);                // NotFoundError NOT_FOUND Không tìm thấy đơn hàng o9
  }
}`
        }
      },
      {
        h: "cause: bọc lỗi mà không mất dấu vết",
        p: [
          "Lỗi ở tầng thấp thường khó hiểu với người gọi: `Unexpected token` không cho biết file nào hỏng. Bạn bắt nó và ném lỗi mới có nghĩa hơn. Đừng vứt lỗi cũ: truyền nó vào `cause`, Node in cả hai khi ghi ra log.",
          "Khi nào nên bắt lỗi? Chỉ khi bạn làm được một trong ba việc: xử lý xong (thử lại, dùng giá trị dự phòng có chủ ý), thêm thông tin rồi ném tiếp, hoặc đứng ở tầng ngoài cùng để báo cho người dùng và ghi log. Không thuộc ba việc này thì để lỗi đi tiếp."
        ],
        code: {
          lang: "javascript",
          file: "cause.mjs",
          src: `function readSettings(text) {
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error("settings.json không phải JSON hợp lệ", { cause: err });
  }
}

try {
  readSettings("{port: 3000}");
} catch (e) {
  console.log(e.message);        // settings.json không phải JSON hợp lệ
  console.log(e.cause.message);  // Expected property name or '}' in JSON at position 1 (line 1 column 2)
}`
        }
      },
      {
        h: "Lỗi nghiệp vụ và lỗi hệ thống",
        p: [
          "Lỗi nghiệp vụ là chuyện bình thường của việc kinh doanh: hết hàng, sai mật khẩu, mã giảm giá hết hạn. Người dùng cần biết rõ lý do, và bạn không cần ai dậy lúc nửa đêm. Lỗi hệ thống là hạ tầng hoặc code hỏng: mất kết nối database, đọc thuộc tính của `undefined`. Người dùng chỉ nên thấy \"có lỗi, thử lại sau\", còn chi tiết phải vào log đầy đủ.",
          "Trộn hai loại này dẫn tới hai hậu quả: khách đọc được câu SQL trong thông báo lỗi, hoặc log ngập \"sai mật khẩu\" khiến lỗi thật bị chìm."
        ]
      }
    ],
    summary: [
      "Ném `Error` (không ném chuỗi) khi hàm không làm được việc nó hứa; `finally` luôn chạy.",
      "Lớp lỗi riêng có `code` giúp người gọi phân biệt bằng `instanceof` thay vì so chuỗi thông báo.",
      "Bọc lỗi thì truyền lỗi gốc vào `cause`.",
      "Chỉ bắt lỗi khi xử lý được, thêm được thông tin, hoặc đang ở tầng ngoài cùng.",
      "Lỗi nghiệp vụ báo rõ cho người dùng; lỗi hệ thống giấu chi tiết với người dùng và ghi đủ vào log."
    ],
    pitfalls: [
      "`catch (e) {}` để trống. Lỗi biến mất, triệu chứng hiện ra ở chỗ khác vài giờ sau và không có log nào để lần. Không xử lý được thì đừng bắt.",
      "`catch (e) { console.log(e.message); }` rồi chạy tiếp. Log có một dòng, nhưng phần code sau đó dùng dữ liệu `undefined`. Ném lại hoặc dừng hẳn.",
      "Ném lỗi mới mà không kèm `cause`. Log chỉ còn \"không đọc được cấu hình\", không ai biết vì thiếu file hay sai cú pháp.",
      "So `e.message === \"Not found\"`. Ai đó dịch thông báo sang tiếng Việt là nhánh này không bao giờ chạy nữa. So `code` hoặc `instanceof`.",
      "Đặt `return` trong `finally`. Nó nuốt luôn lỗi đang được ném, hàm trả về như không có gì xảy ra."
    ],
    quiz: [
      {
        q: "`try { await saveOrder(o); } catch (e) { console.log(e.message); } await sendReceipt(o);`. Database chết đúng lúc lưu. Khách nhận được gì?",
        options: ["Không nhận gì, vì lỗi dừng hàm trước khi gửi", "Nhận biên lai cho một đơn không hề được lưu", "Nhận email báo lỗi, vì `catch` đã ghi lại thông báo", "Nhận biên lai sau khi `saveOrder` tự chạy lại"],
        answer: 1,
        explain: "`catch` đã xử lý xong lỗi (theo cách nhìn của JavaScript) nên code chạy tiếp dòng sau. Ghi log không phải là xử lý. Muốn dừng thì ném lại lỗi sau khi ghi, hoặc đừng bắt ở đây."
      },
      {
        q: "Bạn đọc `config.json`, gặp lỗi cú pháp JSON và muốn ném `ConfigError` dễ hiểu hơn. Cách nào giữ được nhiều thông tin nhất cho người trực?",
        options: ["`throw new ConfigError('File cấu hình hỏng')`", "`throw new ConfigError('...', { cause: err })`", "`console.log(err); throw new ConfigError('...')`", "`err.message = 'File cấu hình hỏng'; throw err`"],
        answer: 1,
        explain: "`cause` giữ nguyên lỗi gốc cùng stack của nó, và Node in cả hai. In `err` ra màn hình rồi ném lỗi mới làm hai mẩu tin rời nhau trong log. Sửa `message` thì mất câu gốc cho biết sai ở vị trí nào."
      },
      {
        q: "Khách nhập mã giảm giá đã hết hạn. Nên xử lý thế nào?",
        options: ["Ném lỗi hệ thống, trả \"có lỗi, thử lại sau\"", "Báo rõ mã đã hết hạn, không cần báo động người trực", "Ghi log mức lỗi kèm stack và gửi cảnh báo ngay", "Bỏ qua mã, tính giá gốc và không nói gì với khách"],
        answer: 1,
        explain: "Đây là lỗi nghiệp vụ: hệ thống chạy đúng, khách cần biết lý do. Báo \"thử lại sau\" khiến khách thử mãi. Cảnh báo cho chuyện bình thường làm người trực quen bỏ qua cảnh báo. Im lặng tính giá gốc thì khách phát hiện lúc trả tiền."
      }
    ]
  },

  "p01.m0.t10": {
    sections: [
      {
        h: "Mốc thời gian khác với giờ hiển thị",
        p: [
          "Một mốc thời gian là một điểm trên trục thời gian, giống nhau với mọi người trên trái đất: lúc cuộc gọi bắt đầu, lúc đơn được tạo. Giờ hiển thị là cách ghi mốc đó theo từng nơi: cùng một mốc, Hà Nội ghi 08:00, Tokyo ghi 10:00.",
          "`Date` trong JavaScript chỉ giữ mốc: số mili giây tính từ 1/1/1970 giờ UTC (giờ chuẩn quốc tế, Việt Nam đi trước 7 tiếng, viết là `+07:00`). Bên trong `Date` không có múi giờ. Múi giờ chỉ xuất hiện khi đọc chuỗi vào và khi in ra.",
          "Quy tắc dùng cho cả khóa: lưu và truyền mốc bằng chuỗi ISO 8601 có chữ `Z` ở cuối (nghĩa là UTC), chỉ đổi sang giờ Việt Nam ở bước hiển thị hoặc khi quy tắc kinh doanh nói tới \"ngày\"."
        ],
        code: {
          lang: "javascript",
          file: "instant.mjs",
          src: `const createdAt = new Date("2026-12-25T17:30:00Z");
console.log(createdAt.getTime());       // 1798219800000: con số này là tất cả những gì Date giữ
console.log(createdAt.toISOString());   // 2026-12-25T17:30:00.000Z: dạng để lưu và gửi đi

const vn = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short",
});
console.log(vn.format(createdAt));      // 00:30 26/12/26: ở Việt Nam đã sang ngày 26

// So sánh và tính khoảng cách: dùng số mili giây
const due = new Date("2026-12-28T17:30:00Z");
console.log(due > createdAt, (due - createdAt) / 86_400_000); // true 3  (ngày)`
        }
      },
      {
        h: "Bẫy khi đọc chuỗi ngày",
        p: [
          "Cùng ghi ngày 26/12 nhưng ba chuỗi dưới đây là ba nghĩa khác nhau. Chuỗi chỉ có ngày được hiểu là 0 giờ UTC, tức 7 giờ sáng ở Việt Nam. Chuỗi có giờ mà không ghi múi giờ được hiểu theo giờ của máy đang chạy: đúng trên laptop của bạn, lệch 7 tiếng trên server (server thường đặt UTC).",
          "Vì vậy: chuỗi có giờ thì luôn ghi `Z` hoặc `+07:00`. Và luôn kiểm tra ngày đọc vào có hợp lệ không, vì `new Date` không ném lỗi: nó trả về một `Date` hỏng, hoặc tệ hơn, tự lăn ngày 31/2 sang 3/3."
        ],
        code: {
          lang: "javascript",
          file: "parsing.mjs",
          src: `console.log(new Date("2026-12-26").toISOString());                // 2026-12-26T00:00:00.000Z
console.log(new Date("2026-12-26T00:00:00+07:00").toISOString()); // 2026-12-25T17:00:00.000Z
console.log(new Date("2026-12-26T00:00:00").toISOString());       // tuỳ múi giờ của máy: đừng dùng

const bad = new Date("26/12/2026");
console.log(Number.isNaN(bad.getTime()));                         // true: ngày hỏng, không có lỗi nào
console.log(new Date("2026-02-31").toISOString());                // 2026-03-03T00:00:00.000Z (V8 tự lăn sang tháng 3)`
        }
      },
      {
        h: "\"Hôm nay\" là hôm nay ở đâu?",
        p: [
          "Báo cáo doanh thu ngày 26/12 của cửa hàng ở Việt Nam gồm các đơn từ 00:00 ngày 26 tới trước 00:00 ngày 27 giờ Việt Nam, tức từ 17:00 ngày 25 tới 17:00 ngày 26 giờ UTC. Nếu server dùng ngày UTC, đơn đặt lúc 6 giờ sáng ngày 26 rơi vào báo cáo ngày 25. Khách và kế toán sẽ cãi nhau về con số.",
          "Để lấy ngày theo giờ Việt Nam của một mốc, dùng `Intl.DateTimeFormat` với `timeZone`. Locale `en-CA` in ra dạng `2026-12-26`, tiện để so sánh và gom nhóm. Việt Nam không đổi giờ mùa hè nên cộng `86_400_000` ms là đúng một ngày; ở nơi có đổi giờ, một ngày có thể dài 23 hoặc 25 tiếng."
        ],
        code: {
          lang: "javascript",
          file: "vn-day.mjs",
          src: `const vnDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

const orders = [
  { id: "o1", at: "2026-12-25T16:59:59Z", total: 100 }, // 23:59 ngày 25 ở VN
  { id: "o2", at: "2026-12-25T17:00:00Z", total: 200 }, // 00:00 ngày 26 ở VN
  { id: "o3", at: "2026-12-26T02:00:00Z", total: 300 }, // 09:00 ngày 26 ở VN
];

const revenue = {};
for (const o of orders) {
  const day = vnDay.format(new Date(o.at));
  revenue[day] = (revenue[day] ?? 0) + o.total;
}
console.log(revenue); // { '2026-12-25': 100, '2026-12-26': 500 }`
        }
      },
      {
        h: "Truyền giờ vào hàm và chuyện của Temporal",
        p: [
          "Hàm tự gọi `Date.now()` bên trong rất khó test: hôm nay đúng, tháng sau sai. Cho nó nhận `now` làm tham số: `isOverdue(task, now)`. Code thật truyền `new Date()`, test truyền một ngày cố định.",
          "`Temporal` là bộ công cụ ngày giờ mới của JavaScript, có kiểu riêng cho mốc thời gian, ngày không kèm giờ và giờ kèm múi giờ. Node 26 bật sẵn; Node 24 mà khóa dùng thì chưa có, nên bài này dùng `Date` và `Intl`. Khi dự án của bạn chạy từ Node 26, viết code ngày giờ mới bằng `Temporal`."
        ]
      }
    ],
    summary: [
      "`Date` chỉ giữ một mốc (mili giây từ 1970 giờ UTC); múi giờ chỉ có khi đọc vào và in ra.",
      "Lưu và truyền bằng ISO 8601 có `Z`; đổi sang giờ Việt Nam ở bước hiển thị.",
      "`new Date('2026-12-26')` là 0 giờ UTC, tức 7 giờ sáng ở Việt Nam. Chuỗi có giờ phải ghi `Z` hoặc `+07:00`.",
      "\"Ngày\" trong báo cáo là ngày theo giờ Việt Nam: tính bằng `Intl.DateTimeFormat` với `Asia/Ho_Chi_Minh`.",
      "Cho hàm nhận `now` làm tham số để test được."
    ],
    pitfalls: [
      "Dùng `toISOString().slice(0, 10)` để lấy \"hôm nay\". Từ 0 giờ tới 7 giờ sáng giờ Việt Nam nó trả ngày hôm qua, nên lỗi chỉ xuất hiện buổi sáng sớm.",
      "Đọc chuỗi có giờ mà không có múi giờ. Đúng trên laptop, lệch 7 tiếng trên server. Test bằng cách chạy `TZ=UTC node file.mjs`.",
      "Không kiểm tra ngày hỏng. `new Date('abc')` không ném lỗi; lỗi `RangeError: Invalid time value` nổ ở chỗ khác khi gọi `toISOString()`.",
      "Quên `getMonth()` đếm từ 0: tháng 12 trả về 11. Triệu chứng: báo cáo lệch một tháng.",
      "So sánh hai `Date` bằng `===`. Luôn sai vì là hai object. So `getTime()`."
    ],
    quiz: [
      {
        q: "Người dùng ở Hà Nội đặt hạn công việc là ngày 26/12 và code lưu `new Date('2026-12-26')`. Lúc 8 giờ sáng ngày 26, app báo công việc đã quá hạn. Vì sao?",
        options: ["Mốc đó là 0 giờ UTC, tức 7 giờ sáng ngày 26 ở Hà Nội", "`Date` tự đổi sang giờ của server rồi trừ đi 7 tiếng", "Tháng trong `Date` đếm từ 0 nên bị hiểu thành tháng 11", "Phép so sánh hai `Date` bằng `>` không cho kết quả đúng"],
        answer: 0,
        explain: "Chuỗi chỉ có ngày được hiểu là 0 giờ UTC. Hạn \"trong ngày 26\" phải là hết ngày 26 giờ Việt Nam, tức `2026-12-26T23:59:59.999+07:00`. Chuyện tháng đếm từ 0 chỉ áp dụng cho `getMonth` và `new Date(năm, tháng, ngày)`, không áp dụng cho chuỗi ISO."
      },
      {
        q: "Code chạy `new Date('2026-12-26T09:00:00')`. Trên laptop ở Việt Nam và trên server đặt UTC, kết quả thế nào?",
        options: ["Cùng một mốc, vì chuỗi ISO luôn được hiểu là UTC", "Hai mốc cách nhau 7 tiếng, vì chuỗi thiếu múi giờ", "Cùng một mốc, vì Node luôn chạy theo giờ UTC", "Server ném lỗi, vì chuỗi thiếu chữ `Z` ở cuối"],
        answer: 1,
        explain: "Chuỗi có giờ mà thiếu múi giờ được hiểu theo giờ của máy. Laptop: 02:00 UTC; server: 09:00 UTC. Không có lỗi nào cả. Chỉ chuỗi có mỗi ngày mới mặc định là UTC, nên rất dễ nhầm hai trường hợp."
      },
      {
        q: "Báo cáo doanh thu theo ngày dùng `order.createdAt.toISOString().slice(0, 10)` để gom nhóm. Cửa hàng ở Việt Nam sẽ thấy gì?",
        options: ["Báo cáo đúng, vì `createdAt` đã lưu bằng UTC", "Đơn từ 0 giờ tới trước 7 giờ sáng bị tính vào hôm trước", "Đơn từ 17 giờ tới nửa đêm bị tính sang ngày hôm sau", "Mọi đơn đều bị lùi một ngày so với thực tế"],
        answer: 1,
        explain: "`toISOString` in theo UTC, chậm hơn Việt Nam 7 tiếng, nên 6 giờ sáng ngày 26 vẫn là ngày 25 theo UTC. Lưu bằng UTC là đúng; sai ở bước gom nhóm. Gom bằng `Intl.DateTimeFormat` với `timeZone: 'Asia/Ho_Chi_Minh'`."
      }
    ]
  },

  "p01.m1.t0": {
    videos: [
      { id: "e0AIkYrXAYE", title: "Types vs Interfaces: What I Got Wrong In 2022", channel: "Matt Pocock", lang: "en", minutes: 10, embed: true }
    ],
    sections: [
      {
        h: "Cài TypeScript và thấy lỗi kiểu đầu tiên",
        p: [
          "TypeScript là JavaScript cộng với phần ghi kiểu dữ liệu. Công cụ `tsc` đọc phần ghi kiểu và chỉ ra chỗ dùng sai trước khi bạn chạy chương trình. Lúc chạy, phần ghi kiểu bị xoá sạch: nó không làm chương trình chậm đi, nhưng cũng không bảo vệ bạn lúc chạy.",
          "Làm theo bốn bước: tạo dự án, cài, viết file dưới đây, chạy kiểm tra. Rồi cố tình truyền sai kiểu và đọc thông báo. Đọc lỗi của `tsc` từ trên xuống: tên file, dòng, mã lỗi, rồi câu giải thích."
        ],
        code: {
          lang: "bash",
          file: "terminal",
          src: `mkdir cart && cd cart && npm init -y && npm pkg set type=module
npm i -D typescript@~6.0.2 @types/node@24
mkdir src                                   # rồi tạo src/cart.ts như phần dưới
npx tsc --noEmit --strict src/cart.ts       # kiểm tra kiểu, không tạo file nào
node src/cart.ts                            # chạy thẳng

# Sửa lineTotal(35_000, 2) thành lineTotal("35000", 2) rồi kiểm tra lại:
# src/cart.ts:21:23 - error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.`
        }
      },
      {
        h: "Ghi kiểu cho hàm, object và mảng",
        p: [
          "Ghi kiểu ở ranh giới: tham số và kết quả của hàm. Biến bên trong thì để trình biên dịch tự suy ra, ghi thêm chỉ làm rối. Dấu `?` sau tên nghĩa là có thể vắng mặt, và khi đó giá trị là `undefined`.",
          "Hai object có cùng hình dạng thì dùng thay cho nhau được, không cần cùng tên kiểu (structural typing). Một object có đủ các trường bắt buộc là được chấp nhận. Riêng khi bạn viết object trực tiếp ngay tại chỗ gọi mà thừa trường, `tsc` báo lỗi, vì gần như chắc chắn bạn gõ sai tên."
        ],
        list: [
          "Kiểu cơ bản: `string`, `number`, `boolean`, `bigint`, `null`, `undefined`; mảng `string[]`; tuple (mảng có số phần tử cố định) `[string, number]`.",
          "`unknown`: chưa biết là gì, buộc phải kiểm tra trước khi dùng. Dùng cho dữ liệu từ bên ngoài.",
          "`any`: tắt kiểm tra. Giá trị `any` đi tới đâu, chỗ đó mất bảo vệ. Khóa này không dùng `any`.",
          "`void`: hàm không trả gì đáng dùng. `never`: không bao giờ có giá trị, ví dụ hàm luôn ném lỗi."
        ],
        code: {
          lang: "typescript",
          file: "src/cart.ts",
          src: `interface CartItem {
  sku: string;
  price: number;
  qty: number;
  note?: string;            // có thể vắng mặt
}

function lineTotal(price: number, qty: number): number {
  return price * qty;
}

function cartTotal(items: CartItem[], discount = 0): number {
  const sum = items.reduce((acc, it) => acc + lineTotal(it.price, it.qty), 0); // sum tự suy ra là number
  return Math.max(0, sum - discount);
}

function label(item: CartItem): string {
  return item.sku + (item.note ? \` (\${item.note})\` : "");
}

console.log(lineTotal(35_000, 2));                              // 70000
const items: CartItem[] = [
  { sku: "AO-01", price: 150_000, qty: 2 },
  { sku: "MU-07", price: 90_000, qty: 1, note: "gói quà" },
];
console.log(cartTotal(items, 20_000), items.map(label).join(", ")); // 370000 AO-01, MU-07 (gói quà)`
        }
      },
      {
        h: "interface và type: chọn cái nào",
        p: [
          "Cả hai đều mô tả được hình dạng object, và phần lớn trường hợp dùng cái nào cũng được.",
          "`interface` chỉ mô tả object, kế thừa bằng `extends` cho thông báo lỗi dễ đọc. `type` đặt tên cho mọi loại kiểu: union `'a' | 'b'` (một trong các giá trị), tuple, kiểu hàm. Những thứ này `interface` không viết được.",
          "Quy ước dùng trong khóa: `interface` cho hình dạng object, `type` cho union, tuple, kiểu hàm và kiểu tạo từ kiểu khác. Quan trọng nhất là cả dự án thống nhất một kiểu."
        ],
        code: {
          lang: "typescript",
          file: "src/types.ts",
          src: `interface User {
  id: string;
  email: string;
  createdAt: Date;
}
interface Admin extends User {
  permissions: string[];
}

type Role = "admin" | "member" | "guest";             // chỉ type làm được
type Notify = (userId: string, text: string) => void; // kiểu của một hàm

const greet = (u: User): string => "Chào " + u.email;
const boss: Admin = { id: "u1", email: "an@x.vn", createdAt: new Date(), permissions: ["orders:read"] };
console.log(greet(boss));                             // Chào an@x.vn: Admin có đủ trường của User

const sent: string[] = [];
const notify: Notify = (userId, text) => { sent.push(userId + ": " + text); }; // kiểu tham số suy từ Notify
notify("u1", "Đơn đã giao");
const role: Role = "guest";                           // gõ "gest" là tsc báo ngay
console.log(sent, role);                              // [ 'u1: Đơn đã giao' ] guest`
        }
      },
      {
        h: "Bổ sung kiểu cho thư viện (đọc để biết, dùng ở chương 03)",
        p: [
          "Khai báo hai `interface` cùng tên trong cùng phạm vi thì TypeScript gộp chúng lại (declaration merging). Với code của bạn, đây thường là lỗi trùng tên. Với thư viện, đây là cách chính thức để thêm trường vào kiểu có sẵn, ví dụ thêm `user` vào `Request` của Express sau khi đăng nhập.",
          "Với dữ liệu từ bên ngoài như thân request hay biến môi trường, đừng khai báo kiểu rồi ép bằng `as User`. `as` chỉ là lời hứa với `tsc`. Hãy nhận vào dạng `unknown` rồi kiểm tra; bài Validation lúc runtime dạy cách làm."
        ],
        code: {
          lang: "typescript",
          file: "src/express.d.ts",
          src: `export {}; // biến file này thành module để dùng được declare global

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: "admin" | "member" };
    }
  }
}`
        }
      }
    ],
    summary: [
      "TypeScript kiểm tra kiểu trước khi chạy; lúc chạy phần ghi kiểu bị xoá.",
      "Ghi kiểu cho tham số và kết quả của hàm, để trình biên dịch tự suy phần còn lại.",
      "Kiểu so theo hình dạng, không theo tên; viết object trực tiếp mà thừa trường thì bị báo.",
      "`interface` cho object, `type` cho union, tuple, kiểu hàm.",
      "Dữ liệu chưa rõ kiểu dùng `unknown`, không dùng `any`."
    ],
    pitfalls: [
      "Dùng `any` cho hết lỗi nhanh. Mọi giá trị lấy ra từ nó cũng thành `any`, nên gõ sai tên trường ở cách đó ba hàm không còn ai báo. Dùng `unknown` rồi kiểm tra.",
      "Ép `data as Order` cho dữ liệu đọc từ file. `tsc` im lặng, rồi lúc chạy nổ `Cannot read properties of undefined` ở chỗ dùng.",
      "Ghi kiểu sai cho thứ có thể vắng mặt: `note: string` trong khi dữ liệu cũ không có `note`. Dùng `note?: string` để `tsc` nhắc bạn kiểm tra.",
      "Dùng `String`, `Number` (viết hoa) thay cho `string`, `number`. Viết hoa là kiểu object bọc ngoài và gây lỗi gán khó hiểu."
    ],
    quiz: [
      {
        q: "Bạn cần kiểu cho trạng thái đơn hàng: chỉ nhận `'draft'`, `'paid'` hoặc `'shipped'`. Khai báo nào làm được?",
        options: ["`interface Status { draft; paid; shipped }`", "`type Status = 'draft' | 'paid' | 'shipped'`", "`interface Status extends string { value: 'draft' }`", "`type Status = string` kèm chú thích các giá trị"],
        answer: 1,
        explain: "Đây là union, chỉ `type` viết được. `interface` thứ nhất mô tả một object có ba trường, không phải một trong ba giá trị. `string` kèm chú thích thì gõ sai `'payed'` vẫn được chấp nhận."
      },
      {
        q: "`JSON.parse(text)` trả về `any`. Bạn viết `const order: unknown = JSON.parse(text)`. Dòng tiếp theo `order.total` thì sao?",
        options: ["Chạy bình thường, `unknown` và `any` như nhau", "`tsc` báo lỗi cho tới khi bạn kiểm tra kiểu của `order`", "`tsc` cho qua, nhưng lúc chạy sẽ ném `TypeError`", "`tsc` tự suy ra `total` là số từ nội dung của `text`"],
        answer: 1,
        explain: "`unknown` bắt bạn kiểm tra trước khi đụng vào, đúng thứ cần cho dữ liệu từ ngoài. Nếu để `any` thì `order.total` được cho qua, và lỗi chỉ lộ lúc chạy. `tsc` không đọc nội dung chuỗi nên không suy ra được gì."
      },
      {
        q: "`saveUser(u: User)` cần `id` và `email`. Bạn gọi `saveUser({ id: '1', emial: 'a@x.vn' })`. `tsc` làm gì?",
        options: ["Cho qua, vì object có thể có thêm trường bất kỳ", "Báo lỗi, vì thiếu `email` và có trường lạ `emial`", "Cho qua, rồi tự đổi `emial` thành `email` khi build", "Chỉ cảnh báo, vì structural typing không xét tên trường"],
        answer: 1,
        explain: "Kiểu so theo hình dạng, mà hình dạng gồm tên trường. Object viết trực tiếp tại chỗ gọi còn bị kiểm tra trường thừa, nên lỗi gõ sai lộ ngay. Nếu gán object vào biến trước rồi truyền biến, trường thừa được bỏ qua nhưng trường thiếu vẫn bị báo."
      }
    ]
  },

  "p01.m1.t1": {
    videos: [
      { id: "EcCTIExsqmI", title: "Learn TypeScript Generics In 13 Minutes", channel: "Web Dev Simplified", lang: "en", minutes: 13, embed: true }
    ],
    sections: [
      {
        h: "Generics: kiểu như một tham số",
        p: [
          "Generic cho phép bạn viết một hàm hay class làm việc với nhiều kiểu mà vẫn giữ thông tin kiểu. Thay vì nhận `any` và mất kiểu, bạn khai báo tham số kiểu `<T>` và để compiler nối kiểu đầu vào với kiểu đầu ra.",
          "Ví dụ `first<T>(arr: T[]): T | undefined`. Gọi với `number[]` thì kết quả là `number | undefined`, gọi với `User[]` thì là `User | undefined`. Một cài đặt, nhiều kiểu, không cần ép kiểu.",
          "Vài ký hiệu sẽ gặp bên dưới, bài Utility & mapped types giải thích kỹ: `keyof T` là union tên các trường của `T`; `T[K]` là kiểu của trường `K`; `Record<K, V>` là object có khoá kiểu `K` và giá trị kiểu `V`; `Partial<X>` là `X` với mọi trường có thể vắng mặt."
        ],
        code: {
          lang: "typescript",
          file: "src/first.ts",
          src: `function first<T>(arr: T[]): T | undefined {
  return arr[0];
}

const n = first([10, 20]);             // n: number | undefined
const s = first(["Huế", "Vinh"]);      // s: string | undefined
console.log(n, s?.toUpperCase(), first([])); // 10 HUẾ undefined

// Nếu viết first(arr: any[]): any thì n và s đều là any,
// gõ s.toUperCase() cũng không ai báo.`
        }
      },
      {
        h: "Suy luận kiểu và ràng buộc extends",
        p: [
          "Thường bạn không cần ghi `first<number>(...)`. Compiler tự suy luận `T` từ đối số truyền vào. Chỉ ghi tường minh khi không có đối số để suy luận, ví dụ `new Map<string, User>()`.",
          "Ràng buộc `T extends X` yêu cầu `T` phải có ít nhất cấu trúc của `X`, nhờ đó bạn dùng được thuộc tính của `X` bên trong hàm. `K extends keyof T` giới hạn `K` là một trong các key của `T`, rất hữu ích khi viết hàm truy cập thuộc tính an toàn."
        ],
        code: {
          lang: "typescript",
          file: "src/generics.ts",
          src: `// Partial vì không phải key nào cũng có phần tử (giống kiểu của Object.groupBy, ES2024)
function groupBy<T, K extends PropertyKey>(items: T[], keyFn: (item: T) => K): Partial<Record<K, T[]>> {
  const out: Partial<Record<K, T[]>> = {};
  for (const item of items) {
    const k = keyFn(item);
    (out[k] ??= []).push(item);
  }
  return out;
}

function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((i) => i[key]);
}

type Task = { id: number; status: "todo" | "done"; title: string };
const tasks: Task[] = [{ id: 1, status: "todo", title: "Viết test" }];

const byStatus = groupBy(tasks, (t) => t.status); // Partial<Record<"todo" | "done", Task[]>>
const titles = pluck(tasks, "title");             // string[]
// pluck(tasks, "owner");                         // lỗi: "owner" không phải key của Task
console.log(byStatus.todo?.length, byStatus.done, titles); // 1 undefined [ 'Viết test' ]`
        }
      },
      {
        h: "Class generic trong backend",
        p: [
          "Mẫu hay gặp nhất là repository (lớp lo việc lưu và đọc dữ liệu) và kiểu bọc kết quả. Một `InMemoryRepository<T extends { id: string }>` viết một lần, dùng cho sản phẩm, đơn hàng, người dùng. Một kiểu `Paginated<T>` mô tả kết quả phân trang cho mọi loại dữ liệu.",
          "Nguyên tắc: generic nên xuất hiện ít nhất hai lần trong chữ ký (liên kết đầu vào với đầu ra). Nếu `T` chỉ xuất hiện một lần, bạn thường không cần generic. Và đừng lồng quá nhiều tham số kiểu, vì code sẽ khó đọc hơn lợi ích nó mang lại."
        ],
        code: {
          lang: "typescript",
          file: "src/repository.ts",
          src: `interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
}

class InMemoryRepository<T extends { id: string }> {
  private store = new Map<string, T>();
  save(entity: T): T { this.store.set(entity.id, entity); return entity; }
  findById(id: string): T | undefined { return this.store.get(id); }
  list(page = 1, size = 20): Paginated<T> {
    const all = [...this.store.values()];
    return { items: all.slice((page - 1) * size, page * size), total: all.length, page };
  }
}

type Product = { id: string; name: string; price: number };
const products = new InMemoryRepository<Product>(); // ghi tường minh vì không có đối số để suy ra
products.save({ id: "p1", name: "Áo", price: 150_000 });
products.save({ id: "p2", name: "Mũ", price: 90_000 });
console.log(products.findById("p2")?.name);         // Mũ
console.log(products.list(1, 1));                   // { items: [ {... 'Áo' ...} ], total: 2, page: 1 }`
        }
      }
    ],
    summary: [
      "Generic là tham số kiểu, giúp một cài đặt dùng cho nhiều kiểu mà vẫn an toàn.",
      "Compiler thường tự suy luận tham số kiểu từ đối số.",
      "`T extends X` ràng buộc cấu trúc; `K extends keyof T` giới hạn key hợp lệ.",
      "Generic hữu ích khi liên kết kiểu đầu vào với đầu ra; nếu `T` chỉ xuất hiện một lần thì thường không cần."
    ],
    pitfalls: [
      "Viết generic nhưng bên trong ép `as any`. Kiểu ở ngoài trông đẹp mà bên trong sai không ai biết. Thêm ràng buộc `extends` cho đúng.",
      "Trả `Record<K, T[]>` cho một hàm gom nhóm. `tsc` tin rằng khoá nào cũng có mảng, rồi `groups.done.length` nổ khi không có việc nào xong. Dùng `Partial<Record<...>>` hoặc `Map`.",
      "Ghi tham số kiểu ở mọi lời gọi: `first<number>([1, 2])`. Thừa, và khi dữ liệu đổi kiểu thì phải sửa thêm một chỗ.",
      "Hàm có bốn tham số kiểu trở lên. Thường là hàm đang làm nhiều việc; tách ra."
    ],
    quiz: [
      {
        q: "Với `function pluck<T, K extends keyof T>(items: T[], key: K): T[K][]`, gọi `pluck(users, 'emial')` thì sao?",
        options: ["Trả về mảng toàn `undefined` khi chạy", "`tsc` báo lỗi vì `'emial'` không phải trường của user", "Ném lỗi lúc chạy vì hàm kiểm tra tên trường", "Trả về mảng rỗng vì không có trường nào khớp"],
        answer: 1,
        explain: "`K extends keyof T` giới hạn `key` trong tên các trường có thật, nên gõ sai bị chặn trước khi chạy. Kiểu không sinh ra kiểm tra lúc chạy: nếu bạn chạy bất chấp lỗi thì mới ra mảng `undefined`."
      },
      {
        q: "Chỗ nào bạn PHẢI tự ghi tham số kiểu thì mới dùng tiếp được một cách an toàn?",
        options: ["`first(['a', 'b'])`", "`const cache = new Map()`", "`[1, 2].map((n) => String(n))`", "`pluck(tasks, 'title')`"],
        answer: 1,
        explain: "`new Map()` không có đối số nào để suy ra kiểu, nên thành `Map<any, any>` và mất kiểm tra. Ghi `new Map<string, User>()`. Ba trường hợp kia đều có đối số nên trình biên dịch tự suy ra đúng."
      },
      {
        q: "Đồng nghiệp viết `function log<T>(x: T): void`. Nhận xét nào đúng khi review?",
        options: ["Sai cú pháp, vì hàm generic phải có kết quả trả về", "`T` không nối gì với gì, `x: unknown` là đủ và gọn hơn", "Phải thêm `T extends object` thì mới gọi được với chuỗi", "Nên đổi thành `x: any` để nhận được mọi kiểu dữ liệu"],
        answer: 1,
        explain: "Generic có ích khi nối kiểu đầu vào với đầu ra hoặc giữa hai tham số. Ở đây `T` chỉ xuất hiện một lần. `unknown` nhận mọi kiểu mà vẫn giữ kiểm tra bên trong hàm; `any` cũng nhận mọi kiểu nhưng tắt kiểm tra."
      }
    ]
  },

  "p01.m1.t2": {
    videos: [
      { id: "xsfdypZCLQ8", title: "This Is One Of My Favorite TypeScript Features", channel: "Web Dev Simplified", lang: "en", minutes: 5, embed: true }
    ],
    sections: [
      {
        h: "Union và narrowing",
        p: [
          "Union `A | B` nghĩa là giá trị thuộc một trong các kiểu. Trước khi dùng thuộc tính riêng của `A`, bạn phải thu hẹp kiểu (narrowing) để compiler biết chắc giá trị đang là `A`.",
          "Compiler phân tích luồng điều khiển (control flow analysis) và tự thu hẹp kiểu sau các phép kiểm tra: `typeof x === 'string'`, `x instanceof Date`, `'email' in x`, `x !== null`, hoặc sau một `return` sớm. Khi phép kiểm tra phức tạp, tách thành type guard: hàm trả `x is User`. Trả `true` là bạn cam kết `x` đúng kiểu đó, nên phải kiểm tra đủ mọi trường."
        ],
        code: {
          lang: "typescript",
          file: "src/narrowing.ts",
          src: `interface User { id: string; email: string }

function isUser(x: unknown): x is User {
  return typeof x === "object" && x !== null
    && "id" in x && typeof x.id === "string"
    && "email" in x && typeof x.email === "string";
}

function show(input: string | Date | null): string {
  if (input === null) return "(trống)";                  // return sớm: từ đây không còn null
  if (typeof input === "string") return input.trim();    // ở đây là string
  return input.toISOString().slice(0, 10);               // chỉ còn Date
}

const raw: unknown = JSON.parse('{"id":"u1","email":"an@x.vn"}');
console.log(isUser(raw) ? raw.email : "không phải user"); // an@x.vn
console.log(isUser({ id: 1 }), isUser(null));             // false false
console.log(show("  a "), show(null), show(new Date("2026-12-26T00:00:00Z"))); // a (trống) 2026-12-26`
        }
      },
      {
        h: "Discriminated union: mô hình hóa trạng thái",
        p: [
          "Discriminated union là union các object cùng có một thuộc tính literal làm nhãn, thường tên `status`, `type` hoặc `kind`. Kiểm tra nhãn là compiler biết ngay đang ở nhánh nào và những thuộc tính nào tồn tại.",
          "So sánh với cách viết một object có mọi trường optional `{ loading?: boolean; data?: T; error?: string }`. Cách đó cho phép những trạng thái vô lý như vừa có `data` vừa có `error`. Với discriminated union, trạng thái không hợp lệ không biểu diễn được. Đây là ý 'make illegal states unrepresentable'."
        ],
        code: {
          lang: "typescript",
          file: "src/payment-state.ts",
          src: `type PaymentState =
  | { status: "pending" }
  | { status: "succeeded"; transactionId: string; paidAt: Date }
  | { status: "failed"; reason: string; retryable: boolean };

function describe(p: PaymentState): string {
  switch (p.status) {
    case "pending":
      return "Đang xử lý";
    case "succeeded":
      return "Đã thanh toán: " + p.transactionId; // chỉ nhánh này có transactionId
    case "failed":
      return p.retryable ? "Lỗi, có thể thử lại" : "Lỗi: " + p.reason;
    default: {
      const unreachable: never = p; // thêm trạng thái mới mà quên xử lý sẽ lỗi ở đây
      return unreachable;
    }
  }
}

console.log(describe({ status: "succeeded", transactionId: "tx9", paidAt: new Date() })); // Đã thanh toán: tx9
console.log(describe({ status: "failed", reason: "thẻ hết hạn", retryable: false }));      // Lỗi: thẻ hết hạn`
        }
      },
      {
        h: "Kiểm tra đủ trường hợp, và kiểu kết quả ok/error",
        p: [
          "Mẹo `const x: never = p` trong nhánh `default` gọi là exhaustiveness check. Nếu sau này bạn thêm trạng thái `refunded` mà quên xử lý trong `switch`, `p` ở nhánh default sẽ có kiểu `{ status: 'refunded' }` chứ không phải `never`, và compiler báo lỗi ngay. Compiler bắt lỗi thay bạn thay vì đợi bug lên production.",
          "Một dạng dùng suốt khóa là kiểu kết quả: hoặc thành công có `value`, hoặc hỏng có `error`. Nó hợp với chuyện hỏng thường ngày như mã giảm giá hết hạn. Người gọi không lấy được `value` nếu chưa kiểm tra `ok`, nên không quên được. Còn lỗi bất thường thì vẫn dùng `throw`."
        ],
        code: {
          lang: "typescript",
          file: "src/result.ts",
          src: `type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
type CouponError = "không tồn tại" | "hết hạn";

const coupons = new Map([["TET", { percent: 10, until: "2027-02-10" }], ["CU", { percent: 5, until: "2025-01-01" }]]);

function findCoupon(code: string, today: string): Result<number, CouponError> {
  const c = coupons.get(code);
  if (!c) return { ok: false, error: "không tồn tại" };
  if (c.until < today) return { ok: false, error: "hết hạn" };
  return { ok: true, value: c.percent };
}

for (const code of ["TET", "CU", "ABC"]) {
  const r = findCoupon(code, "2026-12-26");
  if (!r.ok) console.log(code, "bị từ chối:", r.error); // r.value ở đây là lỗi biên dịch
  else console.log(code, "giảm", r.value + "%");
}
// TET giảm 10% / CU bị từ chối: hết hạn / ABC bị từ chối: không tồn tại`
        }
      }
    ],
    summary: [
      "Union cần narrowing trước khi truy cập thuộc tính riêng; compiler hiểu `typeof`, `instanceof`, `in`, so sánh và return sớm.",
      "Discriminated union dùng một thuộc tính literal làm nhãn để phân biệt các biến thể.",
      "Mô hình trạng thái bằng union giúp trạng thái vô lý không biểu diễn được.",
      "Gán cho `never` ở nhánh default để compiler báo khi thiếu trường hợp."
    ],
    pitfalls: [
      "Biểu diễn trạng thái bằng một object nhiều trường `?`. Triệu chứng: `if (data && !error && !loading)` rải khắp nơi và luôn thiếu một tổ hợp. Chuyển sang discriminated union.",
      "Viết `x is User` nhưng chỉ kiểm tra `id`. `tsc` tin bạn, và `x.email.trim()` nổ lúc chạy. Kiểm tra đủ mọi trường hoặc dùng Zod.",
      "Dùng `default: return ''` thay cho phép gán `never`. Thêm trạng thái mới thì không ai báo, người dùng thấy một ô trống.",
      "Kiểm tra `if (x.total)` để loại `undefined`: giá trị 0 cũng bị loại theo. So `x.total !== undefined`."
    ],
    quiz: [
      {
        q: "`PaymentState` có ba dạng như ví dụ trong bài. Dòng `console.log(p.transactionId)` đặt ngoài `switch` thì `tsc` báo gì?",
        options: ["Không báo gì, giá trị là `undefined` khi chưa thanh toán", "Báo lỗi, vì không phải dạng nào cũng có `transactionId`", "Báo lỗi, vì `transactionId` phải được ép kiểu bằng `as`", "Không báo gì nếu `p` đã được gán giá trị trước đó"],
        answer: 1,
        explain: "Trước khi kiểm tra nhãn, `tsc` chỉ cho dùng trường có ở mọi dạng. Kiểm tra `p.status === 'succeeded'` rồi mới đọc. Ép kiểu bằng `as` làm hết lỗi nhưng bỏ mất đúng sự bảo vệ mà bạn cần."
      },
      {
        q: "Team thêm trạng thái `'refunded'` vào union nhưng quên sửa hàm `describe`. Nhờ dòng `const unreachable: never = p`, chuyện gì xảy ra?",
        options: ["Hàm trả chuỗi rỗng cho đơn hoàn tiền khi chạy", "`tsc` báo lỗi ngay tại dòng đó khi kiểm tra kiểu", "Chương trình ném lỗi khi gặp đơn hoàn tiền đầu tiên", "Không có gì, vì nhánh `default` đã nhận mọi giá trị"],
        answer: 1,
        explain: "Ở nhánh `default`, `p` giờ có thể là dạng `refunded` nên không gán được cho `never`. Lỗi hiện lúc kiểm tra kiểu, trước khi ai đó đụng vào. Bản thân phép gán không ném lỗi lúc chạy, nên phải thật sự chạy `tsc` trong CI."
      },
      {
        q: "Hàm tìm mã giảm giá có thể thất bại vì mã sai hoặc hết hạn, và màn hình cần hiện đúng lý do. Trả về dạng nào hợp nhất?",
        options: ["Số phần trăm, hoặc `-1` nếu mã sai, `-2` nếu hết hạn", "Object có `value?` và `error?`, cái nào không có thì bỏ trống", "`{ ok: true, value }` hoặc `{ ok: false, error }`", "Số phần trăm, hoặc `null` cho mọi trường hợp hỏng"],
        answer: 2,
        explain: "Union có nhãn `ok` buộc người gọi kiểm tra trước khi lấy `value`, và giữ được lý do. `-1` vẫn là số nên quên kiểm tra là thành giảm giá âm. Hai trường `?` cho phép cả hai cùng có hoặc cùng không. `null` thì mất lý do."
      }
    ]
  },

  "p01.m1.t3": {
    videos: [
      { id: "BhNSauna0eo", title: "You are a Junior Dev if You Don’t Know These 18 TypeScript Utility Types", channel: "Web Dev Simplified", lang: "en", minutes: 22, embed: true }
    ],
    sections: [
      {
        h: "Utility types dựng sẵn",
        p: [
          "Một người dùng trong hệ thống có nhiều hình dạng: bản lưu trong database, bản trả ra cho client (không có mật khẩu), bản client gửi lên để sửa. Viết tay ba `interface` thì sớm muộn chúng lệch nhau. TypeScript có sẵn các utility type để tạo kiểu mới từ kiểu gốc, gốc đổi thì các bản kia đổi theo. DTO (data transfer object) là tên gọi chung của kiểu dữ liệu gửi qua lại giữa client và server."
        ],
        list: [
          "`Partial<T>`: mọi thuộc tính thành optional. Hợp cho DTO cập nhật (PATCH).",
          "`Required<T>`, `Readonly<T>`: ngược lại, bắt buộc hoặc chỉ đọc.",
          "`Pick<T, K>` và `Omit<T, K>`: chọn hoặc bỏ một số thuộc tính, ví dụ bỏ `passwordHash` khỏi response.",
          "`Record<K, V>`: object có key kiểu `K`, giá trị kiểu `V`.",
          "`ReturnType<F>`, `Parameters<F>`, `Awaited<T>`: lấy kiểu trả về, kiểu tham số, kiểu sau khi await."
        ]
      },
      {
        h: "keyof, typeof và mapped type",
        p: [
          "`keyof T` cho union các key của `T`. `typeof x` ở vị trí kiểu lấy kiểu của một giá trị. Kết hợp `as const` với `typeof` giúp bạn khai báo dữ liệu một lần rồi suy ra kiểu, ví dụ danh sách role hợp lệ.",
          "Mapped type duyệt qua các key để tạo kiểu mới: `{ [K in keyof T]: ... }`. `Partial` và `Readonly` dựng sẵn chính là mapped type. Có thể thêm hoặc bỏ modifier bằng `?`, `-?`, `readonly`."
        ],
        code: {
          lang: "typescript",
          file: "src/user.types.ts",
          src: `interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: "admin" | "member";
}

type UpdateUserDto = Partial<Pick<User, "email" | "role">>;

const ROLES = ["admin", "member", "guest"] as const;
type Role = (typeof ROLES)[number];               // "admin" | "member" | "guest"

type Validators<T> = { [K in keyof T]: (value: T[K]) => boolean };
const userValidators: Partial<Validators<User>> = {
  email: (v) => v.includes("@"),                  // v được suy ra là string
};

async function loadUser(): Promise<User> {
  return { id: "u1", email: "an@x.vn", passwordHash: "$argon2id$...", role: "member" };
}
type Loaded = Awaited<ReturnType<typeof loadUser>>; // User

const user: Loaded = await loadUser();
const patch: UpdateUserDto = { role: "admin" };     // gửi một phần cũng được
const isRole = (s: string): s is Role => ROLES.some((r) => r === s);
console.log({ ...user, ...patch }.role, userValidators.email?.(user.email), isRole("boss")); // admin true false`
        }
      },
      {
        h: "Kiểu không xoá được dữ liệu: loại trường nhạy cảm lúc chạy",
        p: [
          "`Omit<User, 'passwordHash'>` chỉ đổi cách TypeScript nhìn object. Lúc chạy, `passwordHash` vẫn nằm nguyên ở đó và đi thẳng ra ngoài khi bạn trả JSON. Muốn bỏ thật thì phải tạo object mới.",
          "`Omit` còn một bẫy nữa: gõ sai tên trường nó không báo. `Omit<User, 'pasword_hash'>` biên dịch bình thường và không bỏ gì cả. Với dữ liệu trả ra ngoài, dùng `Pick` và liệt kê trường được phép: thêm trường nhạy cảm mới vào `User` thì nó không tự lọt ra."
        ],
        code: {
          lang: "typescript",
          file: "src/public-user.ts",
          src: `interface User { id: string; email: string; passwordHash: string; role: "admin" | "member" }
type PublicUser = Pick<User, "id" | "email" | "role">;

const row: User = { id: "u1", email: "an@x.vn", passwordHash: "$argon2id$...", role: "member" };

const leaked: PublicUser = row;          // tsc cho qua: row có đủ trường
console.log(JSON.stringify(leaked));     // {"id":"u1","email":"an@x.vn","passwordHash":"$argon2id$...","role":"member"}

function toPublicUser(u: User): PublicUser {
  return { id: u.id, email: u.email, role: u.role }; // object mới, chỉ có trường được phép
}
console.log(JSON.stringify(toPublicUser(row)));      // {"id":"u1","email":"an@x.vn","role":"member"}`
        }
      },
      {
        h: "Conditional type",
        p: [
          "Conditional type có dạng `T extends U ? X : Y`, giống toán tử ba ngôi nhưng cho kiểu. Khi `T` là một tham số kiểu đứng trần (không bọc trong `[T]` hay `T[]`) và được truyền vào một union, conditional type được phân phối lên từng thành viên (distributive conditional type). `Exclude<T, U>` dựng sẵn chính là `T extends U ? never : T`.",
          "Từ khóa `infer` cho phép trích một phần kiểu, ví dụ lấy kiểu phần tử của mảng. Conditional type mạnh nhưng dễ khó đọc. Trong code ứng dụng, bạn chủ yếu dùng utility type có sẵn; tự viết conditional type phức tạp thường chỉ cần khi làm thư viện."
        ],
        code: {
          lang: "typescript",
          file: "src/conditional.ts",
          src: `type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
type A = ElementOf<string[]>;                    // string

type NonNullableFields<T> = { [K in keyof T]-?: NonNullable<T[K]> };
type B = NonNullableFields<{ name?: string | null }>; // { name: string }

type Status = "todo" | "doing" | "done";
type Open = Exclude<Status, "done">;             // "todo" | "doing"

// Phần này chỉ có kiểu, chạy sẽ không in gì. Trong VS Code, rê chuột lên A, B, Open để xem kết quả.
const a: A = "được";
const open: Open = "todo";   // đổi thành "done" là tsc báo lỗi TS2322
console.log(a, open);        // được todo`
        }
      }
    ],
    summary: [
      "Utility type như `Partial`, `Pick`, `Omit`, `Record` giúp dẫn xuất kiểu từ kiểu gốc.",
      "`as const` kết hợp `typeof` cho phép khai báo dữ liệu một lần và suy ra kiểu.",
      "Mapped type duyệt key để tạo kiểu mới; conditional type chọn kiểu theo điều kiện và phân phối trên union.",
      "Dẫn xuất kiểu giúp các DTO tự đồng bộ khi entity thay đổi."
    ],
    pitfalls: [
      "Tin `Omit` hoặc `Pick` xoá được trường lúc chạy. Triệu chứng: mở tab Network thấy `passwordHash` trong phản hồi. Tạo object mới trước khi trả.",
      "Gõ sai tên trong `Omit<User, 'pasword'>`. Không có lỗi nào và trường vẫn còn trong kiểu. Ưu tiên `Pick`, vì `Pick` báo khi tên không tồn tại.",
      "Viết tay DTO lặp lại các trường của `User`. Sáu tháng sau thêm một trường, một bên có một bên không.",
      "Viết conditional type lồng ba tầng trong code ứng dụng. Thông báo lỗi dài nửa trang và đồng nghiệp không sửa nổi. Khai báo kiểu tường minh thường đủ."
    ],
    quiz: [
      {
        q: "API sửa hồ sơ cho phép client gửi `email`, `name` hoặc cả hai, và không được đụng tới `role`. Kiểu nào cho phần thân request là đúng?",
        options: ["`Partial<User>`", "`Partial<Pick<User, 'email' | 'name'>>`", "`Pick<User, 'email' | 'name'>`", "`Omit<User, 'role' | 'id'>`"],
        answer: 1,
        explain: "`Pick` giới hạn đúng hai trường, `Partial` cho phép gửi một phần. `Partial<User>` cho phép cả `role`, mở đường tự nâng quyền. Chỉ `Pick` thì bắt gửi cả hai. `Omit` để lọt mọi trường khác, kể cả `passwordHash`."
      },
      {
        q: "Với `const SIZES = ['S', 'M']` (không có `as const`), `(typeof SIZES)[number]` là kiểu gì?",
        options: ["`'S' | 'M'`", "`string`", "`string[]`", "`'S'`"],
        answer: 1,
        explain: "Không có `as const`, TypeScript coi đây là mảng chuỗi bất kỳ vì bạn còn có thể thêm phần tử, nên phần tử có kiểu `string`. Thêm `as const` thì mới ra `'S' | 'M'`. Đây là chỗ hay quên khi khai báo danh sách giá trị hợp lệ."
      },
      {
        q: "Hàm `getMe(): Omit<User, 'passwordHash'>` có thân là `return user;`, với `user` đọc từ database. Client nhận được gì?",
        options: ["Đủ trường trừ `passwordHash`, vì kiểu trả về đã bỏ nó", "Cả `passwordHash`, vì kiểu không đổi dữ liệu lúc chạy", "Lỗi biên dịch, vì `user` thừa trường so với kiểu trả về", "Lỗi lúc chạy, vì `Omit` kiểm tra object trước khi trả"],
        answer: 1,
        explain: "Kiểu bị xoá trước khi chạy, nên object đi ra nguyên vẹn. `tsc` cũng không báo: kiểm tra trường thừa chỉ áp dụng cho object viết trực tiếp, không áp dụng cho biến. Phải tạo object mới chỉ gồm trường được phép."
      }
    ]
  },

  "p01.m1.t4": {
    videos: [
      { id: "eJXVEju3XLM", title: "The TSConfig Cheat Sheet", channel: "Matt Pocock", lang: "en", minutes: 6, embed: true }
    ],
    sections: [
      {
        h: "Cài phiên bản nào, và chạy tsc thế nào",
        p: [
          "`tsconfig.json` ở gốc dự án cho `tsc` biết file nào cần kiểm tra và kiểm tra chặt tới đâu. Có file này rồi thì chỉ cần `npx tsc --noEmit` để kiểm tra, `npx tsc` để build ra thư mục `dist`.",
          "Khóa dùng `typescript@~6.0.2`. Bản mới nhất trên npm là dòng 7, được viết lại bằng Go và kiểm tra nhanh hơn nhiều, nhưng tới cuối 2026 thì typescript-eslint (chương 06) và Nest CLI (chương 03) vẫn cần bản 6.0. Cú pháp và mặc định trong khóa giống nhau ở cả hai bản. Muốn biết lúc bạn đọc đã khác chưa: `npm view typescript-eslint peerDependencies`."
        ],
        code: {
          lang: "bash",
          file: "terminal",
          src: `npm i -D typescript@~6.0.2 @types/node@24
npm pkg set scripts.typecheck="tsc --noEmit" scripts.build="tsc"
npm run typecheck      # không in gì là đạt
npm run build          # tạo dist/*.js
node dist/main.js`
        }
      },
      {
        h: "strict: bật ngay từ ngày đầu",
        p: [
          "`\"strict\": true` là một cờ gộp, bật cùng lúc nhiều kiểm tra: `strictNullChecks` (null và undefined là kiểu riêng, phải xử lý), `noImplicitAny` (cấm tham số không có kiểu bị ngầm hiểu là any), `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`, `alwaysStrict`, `useUnknownInCatchVariables` (biến trong `catch` là `unknown`). Các bản TypeScript mới có thể thêm cờ vào nhóm này, nên nâng cấp TS đôi khi làm lộ lỗi mới.",
          "Từ TypeScript 6.0, `strict` mặc định là `true`, nhưng nhiều dự án và template cũ vẫn ghi `false`; hãy ghi tường minh `\"strict\": true` để không phụ thuộc phiên bản. Bật ở dự án cũ có thể phát sinh hàng trăm lỗi, nhưng phần lớn là bug tiềm ẩn thật, chủ yếu quanh null và undefined.",
          "Một thay đổi mặc định khác của TypeScript 6.0 hay làm người mới bối rối: `types` mặc định là `[]`, tức không tự nạp mọi gói `@types/*` nữa. Dự án Node cần khai báo `\"types\": [\"node\"]` (thêm `vitest/globals` nếu dùng global của Vitest), nếu không sẽ gặp lỗi kiểu như không tìm thấy `process`."
        ]
      },
      {
        h: "noUncheckedIndexedAccess và các cờ nên bật thêm",
        p: [
          "Mặc định, `arr[0]` có kiểu `T` dù mảng có thể rỗng, và `record[key]` có kiểu giá trị dù key có thể không tồn tại. `noUncheckedIndexedAccess` thêm `| undefined` vào các truy cập theo chỉ số, buộc bạn kiểm tra. Cờ này không nằm trong `strict` nên phải bật riêng.",
          "Các cờ hữu ích khác: `noImplicitOverride` (bắt buộc từ khóa `override`), `exactOptionalPropertyTypes` (phân biệt thuộc tính vắng mặt và thuộc tính bằng `undefined`, khá chặt), `noFallthroughCasesInSwitch`, `verbatimModuleSyntax` (buộc ghi `import type` cho import chỉ dùng kiểu)."
        ],
        code: {
          lang: "json",
          file: "tsconfig.json",
          src: `{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "types": ["node"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true,
    "rewriteRelativeImportExtensions": true,
    "skipLibCheck": true,
    "sourceMap": true
  },
  "include": ["src"]
}`
        }
      },
      {
        h: "module resolution và paths",
        p: [
          "`module` và `moduleResolution` quyết định TypeScript hiểu import theo cách nào. Với code chạy trực tiếp trên Node, dùng `NodeNext`: TS tuân theo quy tắc ESM/CJS thật của Node, dựa vào trường `type` trong package.json, và yêu cầu ghi đuôi file trong import tương đối của ESM. Với code đi qua bundler (Vite, frontend), dùng `\"moduleResolution\": \"bundler\"`.",
          "`paths` tạo alias như `@/modules/user`, với đường dẫn tính tương đối từ file tsconfig (không cần `baseUrl`: bị đánh dấu bỏ ở 6.0 và đã gỡ hẳn ở 7.0). Lưu ý quan trọng: `paths` chỉ ảnh hưởng tới việc kiểm tra kiểu, `tsc` không viết lại đường dẫn trong output. Khi chạy, Node sẽ không tìm thấy `@/...` trừ khi bạn dùng bundler, công cụ như `tsc-alias`, hoặc tính năng `imports` với tiền tố `#` trong package.json mà Node hỗ trợ sẵn.",
          "Node bản mới (22.18+, 23.6+) chạy được file `.ts` trực tiếp bằng type stripping: chỉ xóa chú thích kiểu, không kiểm tra kiểu và không đọc tsconfig. Cơ chế này chỉ xoá được, không sinh code, nên không nhận `enum`, `namespace`, và cách viết tắt `constructor(private readonly x: T)` (parameter property). Bật `erasableSyntaxOnly` để `tsc` báo sớm. Thay cho parameter property, khai báo field rồi gán trong constructor như các bài sau của chương này. Dự án NestJS từ chương 03 build bằng Nest CLI nên vẫn dùng dạng viết tắt.",
          "Về đuôi file trong import: chạy thẳng `.ts` thì ghi `./date.ts`, và `rewriteRelativeImportExtensions` để `tsc` đổi thành `./date.js` khi build. Dự án NestJS ghi `./date.js` ngay từ đầu. Bài Modules giải thích vì sao."
        ],
        code: {
          lang: "json",
          file: "package.json",
          src: `{
  "type": "module",
  "imports": {
    "#modules/*": "./dist/modules/*"
  }
}`
        }
      },
      {
        h: "Chép tsconfig cũ gặp lỗi gì",
        p: [
          "Phần lớn hướng dẫn trên mạng viết cho TypeScript 4 và 5. Chép về dùng với bản 7 thì `tsc` từ chối, còn bản 6 thì cảnh báo. Cách sửa từng dòng:"
        ],
        list: [
          "`\"baseUrl\": \".\"` (lỗi TS5102): xoá đi, `paths` tự tính từ vị trí file tsconfig.",
          "`\"moduleResolution\": \"node\"` (TS5108): đổi thành `NodeNext` cho code chạy trên Node, `bundler` cho code đi qua Vite.",
          "`\"target\": \"ES5\"` (TS5108): đổi thành `ES2023`; Node 24 hiểu hết.",
          "`\"esModuleInterop\": false` (TS5108): xoá đi, bây giờ luôn bật.",
          "`paths` ghi `\"src/*\"` không có `./` (TS5090): đổi thành `\"./src/*\"`."
        ]
      }
    ],
    summary: [
      "`strict: true` gộp nhiều kiểm tra quan trọng, đặc biệt `strictNullChecks` và `noImplicitAny`.",
      "`noUncheckedIndexedAccess` không nằm trong strict nhưng rất đáng bật để bắt lỗi truy cập mảng và record.",
      "Code chạy trên Node dùng `NodeNext`; code qua bundler dùng `bundler`.",
      "`paths` không đổi đường dẫn trong output; cần công cụ hoặc `imports` của package.json khi chạy."
    ],
    pitfalls: [
      "Cấu hình `paths`, `tsc` không báo gì, rồi `node dist/main.js` báo `Cannot find package '@/modules'`. `tsc` không đổi alias. Dùng `imports` với tiền tố `#` trong package.json.",
      "Thiếu `\"types\": [\"node\"]`. Triệu chứng: `Cannot find name 'process'` dù đã cài `@types/node`.",
      "Tắt `strict` cho hết lỗi rồi không bao giờ bật lại. Lỗi `undefined` chuyển từ lúc viết code sang lúc khách dùng. Bật từng cờ một và sửa dần.",
      "Chạy tốt bằng `node src/main.ts` nên không ai chạy `tsc`. Node không kiểm tra kiểu và không đọc tsconfig. Đưa `npm run typecheck` vào CI."
    ],
    quiz: [
      {
        q: "Bật `noUncheckedIndexedAccess`, dòng `users[0].email` bỗng báo lỗi dù `users` là `User[]`. Sửa thế nào là đúng?",
        options: ["Ghi `users[0]!.email`, vì mảng này lúc nào cũng có phần tử", "Kiểm tra `users[0]` khác `undefined` rồi mới đọc `email`", "Tắt cờ này đi, vì nó báo nhầm với mảng đã khai báo kiểu", "Ép `(users as User[])[0].email` để giữ lại kiểu cũ"],
        answer: 1,
        explain: "Mảng có thể rỗng, và cờ này nhắc bạn đúng chỗ đó. Dấu `!` chỉ làm `tsc` im, còn mảng rỗng thì vẫn nổ lúc chạy. Ép kiểu không đổi gì vì `users` vốn đã là `User[]`."
      },
      {
        q: "Bạn cấu hình `paths: { '@/*': ['./src/*'] }` và build bằng `tsc`. Điều gì xảy ra khi chạy `node dist/main.js`?",
        options: ["Chạy bình thường vì tsc viết lại alias thành đường dẫn tương đối", "Lỗi không tìm thấy module vì tsc giữ nguyên alias trong output", "tsc từ chối biên dịch vì alias `@/` không hợp lệ", "Chạy bình thường vì Node đọc `paths` trong tsconfig"],
        answer: 1,
        explain: "`paths` chỉ giúp TypeScript kiểm tra kiểu. Output vẫn giữ nguyên `@/...`, và Node không đọc tsconfig nên không hiểu alias này. `tsc` không báo gì cả, nên lỗi chỉ lộ khi chạy bản đã build."
      },
      {
        q: "Dự án đã có `strict: true`. Lỗi nào sau đây vẫn lọt qua `tsc`?",
        options: ["Gọi hàm nhận `string` bằng một giá trị có thể `null`", "Đọc `rates['JPY'].toFixed(2)` khi không có khoá `JPY`", "Tham số không ghi kiểu nên bị hiểu ngầm là `any`", "Dùng `err.message` trong `catch (err)` mà không kiểm tra"],
        answer: 1,
        explain: "`strict` không gồm `noUncheckedIndexedAccess`, nên truy cập theo khoá được coi là luôn có giá trị. Phải bật cờ đó riêng. Ba lỗi kia đều bị chặn bởi `strictNullChecks`, `noImplicitAny` và `useUnknownInCatchVariables`, đều nằm trong `strict`."
      }
    ]
  },

  "p01.m1.t5": {
    videos: [
      { id: "9UVPk0Ulm6U", title: "Zod Makes TypeScript Even Better", channel: "Web Dev Simplified", lang: "en", minutes: 7, embed: true }
    ],
    sections: [
      {
        h: "Vì sao kiểu TypeScript không đủ",
        p: [
          "Kiểu TypeScript bị xoá khi chạy. Dữ liệu client gửi lên (từ chương 03 bạn sẽ thấy nó ở `req.body`) có thể thiếu trường, sai kiểu, hoặc cố tình thêm trường như `role: 'admin'`. Viết `const dto = body as CreateUserDto` chỉ làm `tsc` im lặng, không kiểm tra gì cả.",
          "Mọi dữ liệu đi qua ranh giới hệ thống cần validate lúc chạy: body, query, params của request, biến môi trường, response của API bên thứ ba, message từ queue, file JSON đọc từ đĩa, và cả output của LLM. Nguyên tắc: 'parse, don't validate', tức biến dữ liệu `unknown` thành dữ liệu có kiểu chắc chắn ngay tại cổng vào, bên trong hệ thống không phải kiểm tra lại."
        ]
      },
      {
        h: "Zod: một schema, cả validate lẫn kiểu",
        p: [
          "Zod là một thư viện, cài bằng `npm i zod`.",
          "Zod cho bạn khai báo schema bằng code. Từ schema, bạn vừa validate được dữ liệu lúc chạy, vừa suy ra được kiểu TypeScript bằng `z.infer`. Không còn cảnh interface và logic validate bị lệch nhau.",
          "`schema.parse(x)` trả dữ liệu đã được kiểm tra hoặc ném `ZodError`. `schema.safeParse(x)` không ném mà trả `{ success, data }` hoặc `{ success, error }`, hợp khi bạn muốn tự trả lỗi 400. Mặc định object schema loại bỏ các key không khai báo, giúp chặn việc client gửi thêm trường như `role: 'admin'`. Muốn báo lỗi khi có key lạ thay vì âm thầm bỏ đi, dùng `z.strictObject({...})`.",
          "Ví dụ dưới đây viết theo Zod 4 (bản hiện hành): các định dạng chuỗi là hàm cấp cao như `z.email()`, `z.url()`, và lỗi được gom theo trường bằng `z.flattenError()`. Tài liệu và bài viết cũ dùng Zod 3 với cú pháp `z.string().email()` và `error.flatten()`; cú pháp cũ vẫn chạy nhưng đã bị đánh dấu deprecated. Lưu ý `z.coerce.number()` dùng `Number(x)`, nên chuỗi rỗng `\"\"` thành `0` chứ không báo lỗi."
        ],
        code: {
          lang: "typescript",
          file: "src/users/create-user.schema.ts",
          src: `import { z } from "zod";

export const CreateUserSchema = z.object({
  email: z.email(),
  name: z.string().trim().min(1).max(100),
  age: z.coerce.number().int().min(13).optional(), // query string "20" -> 20
});
export type CreateUserDto = z.infer<typeof CreateUserSchema>;

export function parseCreateUser(body: unknown) {
  const result = CreateUserSchema.safeParse(body);
  if (!result.success) {
    return { ok: false as const, issues: z.flattenError(result.error).fieldErrors };
  }
  return { ok: true as const, value: result.data }; // value có kiểu CreateUserDto
}

console.log(parseCreateUser({ email: "an@x.vn", name: "  An ", age: "20", role: "admin" }));
// { ok: true, value: { email: 'an@x.vn', name: 'An', age: 20 } }: đã cắt khoảng trắng, đổi số, bỏ role
console.log(parseCreateUser({ email: "an", name: "" }));
// { ok: false, issues: { email: [ 'Invalid email address' ], name: [ 'Too small: ...' ] } }`
        }
      },
      {
        h: "Validate biến môi trường khi khởi động",
        p: [
          "Một ứng dụng đọc `process.env.DATABASE_URL` rải rác khắp nơi sẽ chỉ phát hiện cấu hình sai khi đoạn code đó chạy, có khi là lúc đang phục vụ người dùng. Hãy validate toàn bộ biến môi trường một lần khi khởi động và cho process dừng ngay nếu thiếu (fail fast).",
          "Viết schema cho biến môi trường có ba bẫy, đoạn code dưới đã tránh cả ba. `z.url()` chấp nhận `localhost:5432/db` vì nó coi `localhost:` là giao thức, nên phải chỉ rõ `protocol`. `PORT=` để trống thành số 0 và server nghe ở một cổng ngẫu nhiên, nên cần `min(1)`. Đặt mặc định `development` cho `NODE_ENV` thì khi quên cấu hình trên production, ứng dụng âm thầm chạy ở chế độ phát triển, nên ở đây bắt buộc phải khai báo."
        ],
        code: {
          lang: "typescript",
          file: "src/config/env.ts",
          src: `import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_SECRET: z.string().min(32),
});

export function loadEnv(source: Record<string, string | undefined>) {
  const r = EnvSchema.safeParse(source);
  if (r.success) return r.data;
  const lines = r.error.issues.map((i) => "  " + i.path.join(".") + ": " + i.message);
  throw new Error("Cấu hình sai:\\n" + lines.join("\\n")); // chỉ in tên biến, không in giá trị bí mật
}

// Trong ứng dụng thật: export const env = loadEnv(process.env);
try {
  loadEnv({ NODE_ENV: "production", PORT: "", DATABASE_URL: "localhost:5432/db", JWT_SECRET: "ngan" });
} catch (e) {
  if (e instanceof Error) console.log(e.message);
}
// Cấu hình sai:
//   PORT: Too small: expected number to be >=1
//   DATABASE_URL: Invalid URL
//   JWT_SECRET: Too small: expected string to have >=32 characters`
        }
      }
    ],
    summary: [
      "Kiểu TypeScript bị xóa khi chạy; `as` không kiểm tra dữ liệu.",
      "Validate mọi dữ liệu qua ranh giới hệ thống: request, env, API ngoài, message, output LLM.",
      "Zod dùng một schema cho cả validate runtime và suy ra kiểu bằng `z.infer`.",
      "Validate biến môi trường khi khởi động để fail fast."
    ],
    pitfalls: [
      "Validate xong nhưng vẫn dùng `body` gốc thay vì `result.data`. Trường `role: 'admin'` đi thẳng vào database dù schema đã bỏ nó.",
      "Dùng `z.number()` cho tham số trên URL. Luôn lỗi, vì tham số URL là chuỗi. Dùng `z.coerce.number()`, và nhớ nó biến chuỗi rỗng thành 0.",
      "Nhắn thẳng lỗi khi phản hồi của bên thứ ba sai schema về cho người dùng. Đó không phải lỗi của họ: ghi log và báo lỗi phía mình (502), không phải 400.",
      "Đọc `process.env.X` rải rác khắp nơi. Thiếu một biến thì ứng dụng chạy tốt cả tuần, tới lúc ai đó bấm nút xuất hoá đơn mới hỏng."
    ],
    quiz: [
      {
        q: "`const dto = body as CreateOrderDto; total += dto.qty * price;`. Client gửi `{ \"qty\": \"2\" }` thiếu `price`. Chuyện gì xảy ra?",
        options: ["`as` ném lỗi vì `qty` là chuỗi chứ không phải số", "Chạy tiếp, `total` thành `NaN` và có thể được lưu lại", "`as` tự đổi `\"2\"` thành số và đặt `price` bằng 0", "`tsc` chặn lại vì biết client gửi thiếu trường"],
        answer: 1,
        explain: "`as` không sinh ra dòng code nào lúc chạy. `\"2\" * undefined` là `NaN`, và `NaN` lan vào mọi phép cộng sau đó. `tsc` chỉ đọc code của bạn, không thấy dữ liệu client gửi."
      },
      {
        q: "Bạn có `UserSchema` viết bằng Zod và một `interface User` viết tay. Thêm trường `phone` vào interface mà quên schema. Hậu quả?",
        options: ["`tsc` báo ngay vì hai khai báo cùng nói về `User`", "`phone` bị schema bỏ mất, code thấy `undefined`", "Zod tự nhận trường mới từ interface khi chạy lại", "Mọi request có `phone` đều bị từ chối với lỗi 400"],
        answer: 1,
        explain: "`z.object` bỏ các khoá không khai báo, nên `phone` biến mất trong im lặng. Hai khai báo độc lập nên `tsc` không so chúng. Dùng `type User = z.infer<typeof UserSchema>` thì chỉ còn một nơi để sửa. Bị từ chối chỉ khi dùng `z.strictObject`."
      },
      {
        q: "Ứng dụng deploy với `JWT_SECRET` để trống. Đội muốn biết ngay lúc deploy, không phải khi khách đăng nhập. Làm thế nào?",
        options: ["Bọc `try/catch` quanh đoạn ký token và ghi log khi lỗi", "Kiểm tra mọi biến môi trường lúc khởi động, sai thì thoát", "Đặt giá trị mặc định cho `JWT_SECRET` trong code", "Đọc `process.env.JWT_SECRET` lại ở mỗi lần đăng nhập"],
        answer: 1,
        explain: "Kiểm tra một lần khi khởi động và thoát ngay thì bước deploy hỏng, bản cũ vẫn chạy, khách không bị ảnh hưởng. Giá trị mặc định cho khoá bí mật còn nguy hiểm hơn: ai đọc code cũng ký được token."
      }
    ]
  },

  "p01.m1.t6": {
    sections: [
      {
        h: "Chương trình dòng lệnh nói chuyện bằng gì",
        p: [
          "Một chương trình dòng lệnh (CLI) nhận chữ gõ sau tên lệnh, in kết quả, rồi thoát. Script và CI gọi nó cũng như người. Muốn dùng được với cả hai, nó phải giữ bốn quy ước:",
          "Node đưa mọi thứ gõ sau tên lệnh vào `process.argv`. Hai phần tử đầu là đường dẫn của Node và của file, nên tham số thật bắt đầu từ `process.argv.slice(2)`."
        ],
        list: [
          "Kết quả đi ra stdout (`console.log`). Lời báo lỗi đi ra stderr (`console.error`), để `lệnh > file.txt` không lẫn lỗi vào dữ liệu.",
          "Mã thoát (exit code) 0 là thành công, khác 0 là hỏng. CI và `&&` trong Bash chỉ nhìn con số này. Khóa dùng: 1 là làm không được, 2 là gõ sai cách.",
          "Lỗi do người dùng thì in một câu dễ hiểu, không đổ cả stack trace ra màn hình.",
          "Đặt `process.exitCode = 1` rồi để chương trình tự kết thúc. `process.exit(1)` cắt ngang, có thể mất phần chữ chưa kịp in."
        ]
      },
      {
        h: "Đọc và ghi file JSON cho an toàn",
        p: [
          "Lần chạy đầu tiên chưa có file. Đó không phải lỗi: Node ném lỗi có `code` là `ENOENT` và ta coi như danh sách rỗng. Mọi lỗi khác thì ném tiếp. Nếu bạn gộp tất cả thành `catch { return [] }`, một file bị hỏng sẽ được coi là rỗng, và lần ghi kế tiếp xoá sạch dữ liệu của người dùng.",
          "Ghi thẳng `writeFile` lên file thật cũng nguy hiểm. Nó cắt file về rỗng rồi mới ghi; mất điện hay bấm Ctrl+C đúng lúc đó thì còn lại nửa file. Cách an toàn: ghi xong hẳn ra file tạm cùng thư mục, rồi `rename` đè lên file thật. Đổi tên là một thao tác trọn vẹn: người khác thấy hoặc bản cũ, hoặc bản mới, không bao giờ thấy nửa chừng (ghi nguyên tử, atomic write).",
          "File tạm phải nằm cùng thư mục, vì `rename` không đi qua được hai ổ đĩa khác nhau."
        ],
        code: {
          lang: "typescript",
          file: "src/store.ts",
          src: `import { readFile, rename, writeFile } from "node:fs/promises";

export interface Expense { id: number; amount: number; note: string }

export async function load(file: string): Promise<Expense[]> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "ENOENT") return []; // lần chạy đầu: chưa có file
    throw err;                                                                    // lỗi khác (không có quyền...): đừng giấu
  }
  try {
    return JSON.parse(text) as Expense[]; // bản tối giản: dự án thật kiểm tra hình dạng bằng Zod
  } catch (err) {
    throw new Error(\`\${file} không phải JSON hợp lệ, không ghi đè lên nó\`, { cause: err });
  }
}

export async function save(file: string, items: Expense[]): Promise<void> {
  const tmp = \`\${file}.\${process.pid}.tmp\`;
  await writeFile(tmp, JSON.stringify(items, null, 2)); // ghi xong hẳn ra file tạm
  await rename(tmp, file);                              // rồi mới đổi tên đè lên file thật
}`
        }
      },
      {
        h: "Ghép lại: tham số, lệnh con, mã thoát",
        p: [
          "`parseArgs` có sẵn trong Node, tách tham số thành hai nhóm: `positionals` là các từ đứng theo vị trí, `values` là các cờ dạng `--min 50000`. Gặp cờ lạ nó ném lỗi có `code` bắt đầu bằng `ERR_PARSE_ARGS_`. Ở bản tối giản dưới đây lỗi đó rơi vào mã 1; trong dự án chương bạn phải đổi thành mã 2 vì đó là gõ sai cách.",
          "Hàm `main` nhận `argv` và trả về mã thoát thay vì tự đụng vào `process`. Nhờ vậy test gọi được `main([\"add\", \"5\", \"x\"])` mà không phải chạy cả tiến trình."
        ],
        code: {
          lang: "typescript",
          file: "src/cli.ts",
          src: `#!/usr/bin/env node
import { parseArgs } from "node:util";
import { load, save } from "./store.ts";

const FILE = "chi-tieu.json";
const USAGE = \`Cách dùng:
  chi-tieu add <số tiền> <ghi chú>
  chi-tieu list [--min <số tiền>]\`;

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: { min: { type: "string" } },
  });
  const [command, amountText, note] = positionals;

  if (command === "add") {
    const amount = Number(amountText);
    if (!Number.isInteger(amount) || amount <= 0 || !note?.trim()) {
      console.error(USAGE);
      return 2;                                     // người dùng gõ sai cách
    }
    const items = await load(FILE);
    const id = Math.max(0, ...items.map((x) => x.id)) + 1;
    await save(FILE, [...items, { id, amount, note: note.trim() }]);
    console.log(\`Đã ghi #\${id}\`);
    return 0;
  }
  if (command === "list") {
    const min = Number(values.min ?? 0);
    for (const x of await load(FILE)) if (x.amount >= min) console.log(\`\${x.id}\\t\${x.amount}\\t\${x.note}\`);
    return 0;
  }
  console.error(USAGE);
  return 2;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (err) {
  console.error("Lỗi:", err instanceof Error ? err.message : err); // không in cả stack cho người dùng
  process.exitCode = 1;
}`
        }
      },
      {
        h: "Chạy thử, rồi biến thành một lệnh thật",
        p: [
          "Trường `bin` trong package.json nối tên lệnh với file. Dòng đầu `#!/usr/bin/env node` cho Linux và macOS biết phải chạy file bằng Node; trên Windows npm tự tạo file `.cmd` bọc ngoài. `bin` phải trỏ tới file `.js` đã build: Node không chịu xoá kiểu cho file `.ts` nằm trong `node_modules`.",
          "`npm link` đăng ký lệnh trên máy bạn để thử. Trước khi đưa lên npm, chạy `npm publish --dry-run` xem danh sách file sẽ bị công khai; thêm `\"files\": [\"dist\"]` để không đẩy nhầm dữ liệu và file cấu hình."
        ],
        code: {
          lang: "bash",
          file: "terminal",
          src: `node src/cli.ts add 35000 "Cà phê sáng"   # Đã ghi #1
node src/cli.ts add 120000 "Xăng xe"      # Đã ghi #2
node src/cli.ts list --min 50000          # 2  120000  Xăng xe
node src/cli.ts add abc; echo "mã $?"     # in cách dùng, mã 2   (PowerShell: $LASTEXITCODE)

# Mô phỏng file hỏng: dữ liệu cũ không được mất
echo "{hỏng" > chi-tieu.json
node src/cli.ts add 1 "thử"; echo "mã $?" # Lỗi: chi-tieu.json không phải JSON hợp lệ..., mã 1
cat chi-tieu.json                         # vẫn là {hỏng

# Cài thành lệnh trên máy mình
npm pkg set bin.chi-tieu=dist/cli.js files[0]=dist
npm run build && npm link
chi-tieu list
npm unlink -g chi-tieu                    # gỡ ra (đúng tên trong package.json)`
        }
      }
    ],
    summary: [
      "Tham số nằm ở `process.argv.slice(2)`; `parseArgs` tách cờ và từ theo vị trí.",
      "Kết quả ra stdout, lỗi ra stderr, mã thoát 0/1/2; dùng `process.exitCode` thay cho `process.exit()`.",
      "Chưa có file (`ENOENT`) là danh sách rỗng; file hỏng thì dừng, không bao giờ ghi đè.",
      "Ghi file tạm cùng thư mục rồi `rename` để không bao giờ còn nửa file.",
      "`main(argv)` trả về mã thoát thì test được mà không cần chạy tiến trình; `bin` trỏ tới file đã build."
    ],
    pitfalls: [
      "`catch { return []; }` khi đọc file. File hỏng vì một dấu phẩy, lần `add` kế tiếp ghi đè và mất toàn bộ dữ liệu. Chỉ bắt `ENOENT`.",
      "In lỗi bằng `console.log` và thoát mã 0. CI báo xanh trong khi lệnh đã hỏng.",
      "Lấy id mới bằng `items.length + 1`. Xoá một dòng ở giữa rồi thêm mới là trùng id. Lấy số lớn nhất cộng một, hoặc lưu số kế tiếp trong file.",
      "Đường dẫn dữ liệu tính theo thư mục đang đứng (`chi-tieu.json`), nên chạy ở thư mục khác thấy trống. Đó là một lựa chọn, hãy ghi rõ trong hướng dẫn dùng.",
      "Quên đặt nháy quanh tham số có khoảng trắng: `add 35000 Cà phê sáng` thành bốn từ, ghi chú chỉ còn \"Cà\"."
    ],
    quiz: [
      {
        q: "Trong CI có dòng `node cli.js import data.csv && node cli.js report`. File `data.csv` hỏng, `cli.js` in lỗi bằng `console.error` rồi kết thúc bình thường. Chuyện gì xảy ra?",
        options: ["`report` không chạy, vì có chữ in ra stderr", "`report` vẫn chạy, vì mã thoát vẫn là 0", "CI dừng lại, vì `import` không in gì ra stdout", "`report` chạy trước vì `&&` chạy song song hai lệnh"],
        answer: 1,
        explain: "`&&` chỉ nhìn mã thoát. In ra stderr không đổi mã thoát, nên báo cáo được tạo từ dữ liệu thiếu mà CI vẫn xanh. Phải đặt `process.exitCode = 1` khi hỏng."
      },
      {
        q: "Người dùng bấm Ctrl+C đúng lúc chương trình đang `writeFile` thẳng lên `data.json`. Lần chạy sau có thể gặp gì?",
        options: ["File cũ còn nguyên, vì `writeFile` chỉ thay khi ghi xong", "File trống hoặc còn một nửa, `JSON.parse` báo lỗi", "Hệ điều hành tự khôi phục lại bản trước đó của file", "File có cả nội dung cũ lẫn mới, nối tiếp nhau"],
        answer: 1,
        explain: "`writeFile` cắt file về rỗng rồi ghi dần. Bị ngắt giữa chừng thì còn phần dở. Hành vi \"chỉ thay khi xong\" là thứ bạn phải tự tạo bằng cách ghi file tạm rồi `rename`."
      },
      {
        q: "Hàm đọc dữ liệu viết `try { return JSON.parse(await readFile(f, 'utf8')); } catch { return []; }`. Vì sao nguy hiểm khi có lệnh ghi?",
        options: ["Lần chạy đầu chưa có file nên hàm luôn trả mảng rỗng", "File hỏng bị coi là rỗng, lần ghi sau xoá hết dữ liệu", "`catch` không có tên biến lỗi nên là sai cú pháp", "`readFile` không đọc được tiếng Việt nên luôn vào `catch`"],
        answer: 1,
        explain: "Chưa có file thì trả rỗng là đúng. Nguy hiểm ở chỗ file có dữ liệu nhưng hỏng nhẹ, hoặc không có quyền đọc, cũng bị coi là rỗng; ghi đè một lần là mất hết. Chỉ bắt `ENOENT`, còn lại ném tiếp. `catch` không tên biến là cú pháp hợp lệ."
      }
    ]
  },

  "p01.m1.t7": {
    sections: [
      {
        h: "Vì sao viết test ngay từ bây giờ",
        p: [
          "Tới giờ bạn kiểm tra code bằng cách in ra và nhìn. Cách đó chỉ đúng lúc bạn đang nhìn. Tuần sau sửa một dòng, không ai nhìn lại mười trường hợp cũ. Test là đoạn code gọi code của bạn và so kết quả giúp bạn, mỗi lần sửa chạy lại trong vài giây.",
          "Khóa dùng Vitest. Nó đọc được TypeScript, tự tìm mọi file tên kết thúc bằng `.test.ts`. Chương 06 dạy sâu về kiểm thử; bài này đủ cho dự án của chương."
        ],
        code: {
          lang: "bash",
          file: "terminal",
          src: `npm i -D vitest
npm pkg set scripts.test="vitest run"
npm test                                  # chạy hết một lần rồi thoát
npx vitest                                # chạy lại mỗi khi bạn lưu file
npx vitest run src/discount.test.ts       # chỉ một file
npx vitest run -t "làm tròn"              # chỉ các test có chữ này trong tên`
        }
      },
      {
        h: "Hình dạng của một test",
        p: [
          "`it(tên, hàm)` là một test. `expect(kết_quả).toBe(giá_trị)` so sánh; sai thì ném lỗi và test đỏ. `describe` gom các test cùng nói về một thứ. Đặt tên test bằng câu mô tả hành vi, để khi đỏ, đọc tên là biết cái gì hỏng.",
          "`toBe` so như `===`, nên hai object giống nhau vẫn khác. So object và mảng dùng `toEqual`. Test một hàm phải ném lỗi thì đưa vào `expect` một hàm bọc ngoài: `expect(() => discounted(1, 120))`. Gọi thẳng thì lỗi nổ trước khi `expect` kịp nhận. Với hàm async, dùng `await expect(promise).rejects.toThrow(...)`."
        ],
        code: {
          lang: "typescript",
          file: "src/discount.ts và src/discount.test.ts",
          src: `// ----- src/discount.ts -----
export function discounted(price: number, percent: number): number {
  if (percent < 0 || percent > 100) throw new RangeError("percent phải từ 0 tới 100");
  return Math.round(price * (1 - percent / 100));
}

// ----- src/discount.test.ts -----
import { describe, expect, it } from "vitest";
import { discounted } from "./discount.ts";

describe("discounted", () => {
  it("giảm đúng phần trăm và làm tròn tới đồng", () => {
    expect(discounted(99_995, 10)).toBe(89_996);
  });
  it("giữ nguyên giá khi giảm 0%", () => {
    expect(discounted(50_000, 0)).toBe(50_000);
  });
  it("từ chối phần trăm ngoài khoảng 0 tới 100", () => {
    expect(() => discounted(50_000, 120)).toThrow("0 tới 100");
  });
});`
        }
      },
      {
        h: "Đọc test đỏ",
        p: [
          "Đổi `Math.round` thành `Math.floor` rồi chạy lại. Đọc ba thứ: tên test hỏng, dòng `Expected` và `Received` (mong đợi và nhận được), và vị trí trong file test. Từ đó suy ra: kết quả thấp hơn 1 đồng, chỉ ở số lẻ, vậy là chuyện làm tròn.",
          "Test chưa từng đỏ thì chưa đáng tin. Nếu test đầu tiên dùng giá 100.000 thay cho 99.995, đổi `round` thành `floor` nó vẫn xanh, tức là nó không canh giữ việc làm tròn. Viết test xong, sửa hỏng code một chút xem nó có đỏ không, rồi sửa lại."
        ],
        code: {
          lang: "text",
          file: "npm test (rút gọn)",
          src: ` ❯ src/discount.test.ts (3 tests | 1 failed)
   × discounted > giảm đúng phần trăm và làm tròn tới đồng
     → expected 89995 to be 89996 // Object.is equality
   ✓ discounted > giữ nguyên giá khi giảm 0%
   ✓ discounted > từ chối phần trăm ngoài khoảng 0 tới 100

- Expected
+ Received
- 89996
+ 89995
 ❯ src/discount.test.ts:6:36

      Tests  1 failed | 2 passed (3)`
        }
      },
      {
        h: "Chọn trường hợp nào để test",
        p: [
          "Không cần test mọi con số. Chọn những chỗ mà code có thể rẽ hướng khác:"
        ],
        list: [
          "Một trường hợp bình thường, tính tay ra kết quả. Đừng chép kết quả từ chính chương trình.",
          "Đúng biên và sát hai bên biên: miễn phí ship từ 500.000 thì thử 499.999, 500.000.",
          "Rỗng và không có: mảng rỗng, chuỗi rỗng, `undefined`, không tìm thấy.",
          "Đầu vào sai phải bị từ chối, và từ chối đúng lý do.",
          "Mỗi lỗi từng gặp thật: viết test tái hiện nó trước, thấy đỏ, rồi mới sửa code."
        ]
      }
    ],
    summary: [
      "`npm i -D vitest`, file tên `*.test.ts`, `vitest run` để chạy một lần.",
      "`toBe` so giá trị đơn, `toEqual` so object và mảng, `expect(() => f()).toThrow()` cho hàm ném lỗi.",
      "Test đỏ: đọc tên test, `Expected`, `Received`, rồi vị trí.",
      "Test đáng tin là test đã từng đỏ khi code sai.",
      "Test trường hợp thường, biên, rỗng, đầu vào sai, và mỗi lỗi từng gặp."
    ],
    pitfalls: [
      "Quên `await` trước `expect(...).rejects`. Test kết thúc trước khi so sánh nên luôn xanh.",
      "Viết `expect(f(-1)).toThrow()`. Lỗi nổ trước khi `expect` chạy, test đỏ với thông báo khó hiểu. Bọc bằng `() => f(-1)`.",
      "Dùng `toBe` cho object: `expected { a: 1 } to be { a: 1 }`. Hai object khác tham chiếu, dùng `toEqual`.",
      "Chép kết quả chương trình in ra vào test. Code đang sai thì test khoá luôn cái sai đó lại.",
      "Các test dùng chung một biến ở ngoài. Chạy riêng thì xanh, chạy cả file thì đỏ. Tạo dữ liệu mới trong từng test."
    ],
    quiz: [
      {
        q: "Hàm `shippingFee(total)` miễn phí từ 500.000. Bộ test có 100.000 và 900.000, đều xanh. Ai đó đổi `>=` thành `>`. Test báo gì?",
        options: ["Đỏ ở 900.000, vì điều kiện miễn phí đã thay đổi", "Vẫn xanh hết, vì không có test nào ở đúng 500.000", "Đỏ ở cả hai, vì Vitest phát hiện code đã bị sửa", "Báo cảnh báo thiếu test cho giá trị biên"],
        answer: 1,
        explain: "Đổi `>=` thành `>` chỉ khác ở đúng 500.000. Không có test ở biên thì lỗi lọt qua, và khách mua đúng 500.000 bị tính phí. Vitest không tự biết code đổi hay thiếu ca nào."
      },
      {
        q: "Test này luôn xanh dù `loadOrder` không hề ném lỗi: `it('báo lỗi', () => { expect(loadOrder('x')).rejects.toThrow(); })`. Vì sao?",
        options: ["`rejects` chỉ dùng được với hàm không phải async", "Thiếu `await` nên test xong trước khi kiểm tra chạy", "`toThrow` không có tham số nên chấp nhận mọi kết quả", "Tên test phải bắt đầu bằng `should` mới được tính"],
        answer: 1,
        explain: "Không có `await` thì hàm test kết thúc ngay và được tính là đạt, phần kiểm tra chạy sau không ai chờ. Thêm `async` và `await`. `toThrow()` không tham số vẫn đòi phải có lỗi."
      },
      {
        q: "Khách báo: mua 3 món giá 33.333, giảm 10% thì hoá đơn lệch 1 đồng. Nên làm theo thứ tự nào?",
        options: ["Sửa công thức, thử lại bằng tay, rồi báo khách đã xong", "Viết test với đúng số liệu đó, thấy đỏ, sửa cho xanh", "Viết test sau khi sửa, lấy kết quả mới làm đáp án", "Tăng sai số cho phép trong test hiện có lên 1 đồng"],
        answer: 1,
        explain: "Test đỏ trước chứng minh bạn đã tái hiện đúng lỗi; xanh sau chứng minh đã sửa. Viết test sau khi sửa và chép kết quả mới thì không biết kết quả đó có đúng không. Nới sai số là giấu lỗi."
      }
    ]
  },

  "p01.m2.t0": {
    videos: [
      { id: "H3cYspcoSaA", title: "Big O Notation là gì? - Hiểu về độ phức tạp của thuật toán", channel: "TiCungBim DSA", lang: "vi", minutes: 20, embed: true }
    ],
    sections: [
      {
        h: "Big-O đo điều gì",
        p: [
          "Big-O mô tả thời gian chạy hoặc bộ nhớ tăng thế nào khi kích thước đầu vào `n` tăng. Nó bỏ qua hằng số và các số hạng nhỏ, chỉ giữ số hạng tăng nhanh nhất. `3n + 5` là O(n), `n^2 + n` là O(n^2). Big-O không cho biết code chạy bao nhiêu mili giây, nó cho biết code sẽ xử lý tốt hay sụp đổ khi dữ liệu lớn lên.",
          "Các bậc hay gặp, từ nhanh tới chậm: O(1) hằng số, O(log n) như binary search, O(n) duyệt một lượt, O(n log n) sắp xếp tốt, O(n^2) hai vòng lặp lồng nhau, O(2^n) thử mọi tập con. Với n = 1 triệu, O(n log n) khoảng 20 triệu phép tính, còn O(n^2) là 10^12, tức không chạy xong trong thời gian chấp nhận được."
        ]
      },
      {
        h: "Best, worst, average và amortized",
        list: [
          "Worst case: trường hợp xấu nhất, thường là thứ bạn quan tâm khi cam kết độ trễ.",
          "Average case: trung bình trên các đầu vào điển hình. Hash map có tra cứu O(1) trung bình nhưng O(n) trong trường hợp xấu nhất khi mọi key bị đụng độ.",
          "Best case: ít hữu ích, ví dụ tìm tuyến tính gặp ngay phần tử đầu.",
          "Amortized: chi phí trung bình trên một chuỗi thao tác. `array.push` thỉnh thoảng phải cấp phát lại và sao chép toàn bộ mảng (O(n)), nhưng vì dung lượng tăng theo cấp số nhân nên tính gộp mỗi lần push chỉ O(1)."
        ],
        p: [
          "Độ phức tạp bộ nhớ (space complexity) tính phần bộ nhớ thêm mà thuật toán cần. Đệ quy sâu n tầng tốn O(n) bộ nhớ cho call stack, dù bạn không tạo mảng nào."
        ]
      },
      {
        h: "Big-O trong code backend hằng ngày",
        p: [
          "Bạn ít khi tự cài thuật toán sắp xếp, nhưng rất hay vô tình viết O(n^2). Ví dụ điển hình: với mỗi đơn hàng, gọi `users.find()` để tìm người mua. Với 10.000 đơn và 10.000 user, đó là 100 triệu phép so sánh. Dựng một `Map` từ id sang user trước (O(n)) rồi tra cứu O(1) biến tổng chi phí thành O(n).",
          "Nguyên lý tương tự áp dụng cho database: truy vấn không có index là quét toàn bảng O(n), có B-Tree index thì O(log n). Còn lỗi N+1 query là O(n) lần đi-về mạng, mỗi lần tốn vài mili giây, tệ hơn nhiều so với O(n) phép tính trong bộ nhớ."
        ],
        code: {
          lang: "typescript",
          file: "src/join.ts",
          src: `type User = { id: string; name: string };
type Order = { id: string; userId: string };

// O(n * m): find duyệt lại users cho mỗi order
function attachSlow(orders: Order[], users: User[]) {
  return orders.map((o) => ({ ...o, user: users.find((u) => u.id === o.userId) }));
}

// O(n + m): dựng Map một lần, tra cứu O(1)
function attachFast(orders: Order[], users: User[]) {
  const byId = new Map(users.map((u) => [u.id, u] as const));
  return orders.map((o) => ({ ...o, user: byId.get(o.userId) }));
}`
        }
      }
    ],
    summary: [
      "Big-O mô tả tốc độ tăng chi phí theo kích thước đầu vào, bỏ qua hằng số.",
      "Thứ tự thường gặp: O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n).",
      "Amortized O(1) nghĩa là thỉnh thoảng tốn kém nhưng trung bình trên chuỗi thao tác vẫn rẻ.",
      "Lỗi hay gặp nhất ở backend là `find` trong vòng lặp; thay bằng Map để từ O(n^2) xuống O(n)."
    ],
    pitfalls: [
      "Chỉ nhìn Big-O mà bỏ qua hằng số khi n nhỏ. Với vài chục phần tử, cách đơn giản thường đủ nhanh và dễ đọc hơn.",
      "Quên rằng các method như `includes`, `indexOf`, `find`, `splice` trên mảng là O(n), đặt trong vòng lặp là O(n^2).",
      "Bỏ qua chi phí I/O: một vòng lặp O(n) gọi database mỗi lần chậm hơn rất nhiều so với một truy vấn gộp."
    ],
    quiz: [
      {
        q: "Hai vòng lặp lồng nhau, mỗi vòng duyệt n phần tử, có độ phức tạp thời gian là?",
        options: ["O(n)", "O(2n)", "O(n^2)", "O(n log n)"],
        answer: 2,
        explain: "Với mỗi phần tử của vòng ngoài, vòng trong chạy n lần, tổng cộng n * n. O(2n) là hai vòng nối tiếp, rút gọn thành O(n)."
      },
      {
        q: "Vì sao `array.push` được coi là O(1) amortized?",
        options: ["Vì engine cấp sẵn dung lượng đủ lớn nên không bao giờ phải mở rộng", "Vì dung lượng tăng theo cấp số nhân nên lần sao chép O(n) hiếm dần", "Vì mỗi lần mở rộng chỉ cấp thêm đúng một ô, không sao chép dữ liệu", "Vì engine lưu mảng dưới dạng linked list nên thêm cuối luôn O(1)"],
        answer: 1,
        explain: "Thỉnh thoảng mảng phải mở rộng và sao chép, nhưng mỗi lần dung lượng tăng theo một hệ số (ví dụ gấp rưỡi hoặc gấp đôi) nên tổng chi phí cho n lần push là O(n), trung bình O(1) mỗi lần. Nếu chỉ tăng thêm một ô mỗi lần, tổng chi phí sẽ là O(n^2)."
      },
      {
        q: "Tra cứu trong hash map có worst case là bao nhiêu?",
        options: ["O(1)", "O(log n)", "O(n)", "O(n^2)"],
        answer: 2,
        explain: "Trung bình là O(1), nhưng nếu nhiều key đụng độ vào cùng bucket, tra cứu phải duyệt qua chúng, xấu nhất là O(n)."
      }
    ]
  },

  "p01.m2.t1": {
    videos: [
      { id: "uKIFNzqX2a8", title: "Cấu trúc dữ liệu và thuật toán #20: Hash table, hash function | DS&A", channel: "Ông Dev", lang: "vi", minutes: 17, embed: true }
    ],
    sections: [
      {
        h: "Array: liên tục trong bộ nhớ",
        p: [
          "Array lưu phần tử liên tiếp nhau nên truy cập theo chỉ số là O(1): địa chỉ phần tử thứ i tính được trực tiếp. Thêm hoặc xóa ở cuối (`push`, `pop`) là O(1) amortized. Nhưng thêm hoặc xóa ở đầu hay giữa (`unshift`, `shift`, `splice`) là O(n) vì phải dịch chuyển các phần tử phía sau. Tìm kiếm theo giá trị (`includes`, `find`) cũng là O(n).",
          "Array hợp khi bạn cần thứ tự và duyệt tuần tự, ví dụ danh sách kết quả trả về client."
        ]
      },
      {
        h: "Hash Map hoạt động thế nào",
        p: [
          "Hash map dùng hàm băm biến key thành một số, rồi lấy số đó làm vị trí trong mảng bucket bên dưới. Tra cứu, thêm, xóa trung bình O(1). Khi hai key băm vào cùng bucket (collision), bảng phải xử lý thêm, và khi bảng đầy quá một ngưỡng thì được mở rộng và băm lại (rehash).",
          "Trong JS, dùng `Map` thay vì object thuần khi làm từ điển động. `Map` nhận key mọi kiểu (kể cả object), giữ thứ tự chèn, có `size`, và không dính rủi ro key đặc biệt như `__proto__`. Object thuần hợp hơn cho dữ liệu có cấu trúc cố định hoặc cần JSON hóa."
        ],
        list: [
          "Đếm tần suất: đếm số request theo IP, số lần xuất hiện của từ.",
          "Index trong bộ nhớ: tra user theo id thay vì duyệt mảng.",
          "Loại trùng và kiểm tra tồn tại bằng `Set`: đã xử lý message id này chưa (idempotency).",
          "Cache đơn giản trong process."
        ]
      },
      {
        h: "Ví dụ: Two Sum và loại trùng",
        p: [
          "Bài Two Sum là minh họa kinh điển cho việc đổi bộ nhớ lấy tốc độ. Cách vét cạn thử mọi cặp là O(n^2). Dùng map lưu các số đã gặp, với mỗi số chỉ cần hỏi 'số bù đã xuất hiện chưa' trong O(1), tổng cộng O(n) thời gian và O(n) bộ nhớ."
        ],
        code: {
          lang: "typescript",
          file: "src/hashing.ts",
          src: `function twoSum(nums: number[], target: number): [number, number] | null {
  const seen = new Map<number, number>(); // giá trị -> chỉ số
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i]!;
    const j = seen.get(need);
    if (j !== undefined) return [j, i];
    seen.set(nums[i]!, i);
  }
  return null;
}

const processed = new Set<string>();
function handleMessage(msg: { id: string; body: string }) {
  if (processed.has(msg.id)) return;   // đã xử lý: bỏ qua (idempotent)
  processed.add(msg.id);
  // ... xử lý
}

console.log(twoSum([2, 7, 11, 15], 9)); // [0, 1]`
        }
      }
    ],
    summary: [
      "Array: truy cập theo chỉ số O(1), thêm/xóa ở cuối O(1), ở đầu hoặc giữa O(n), tìm theo giá trị O(n).",
      "Hash map và Set: tra cứu, thêm, xóa trung bình O(1) nhờ hàm băm.",
      "Trong JS, dùng `Map`/`Set` cho từ điển và tập hợp động thay vì object thuần.",
      "Đổi bộ nhớ lấy tốc độ bằng hash map là kỹ thuật được dùng nhiều nhất."
    ],
    pitfalls: [
      "Dùng `array.includes` trong vòng lặp để kiểm tra tồn tại. Chuyển mảng sang `Set` trước.",
      "Dùng object làm key trong `Map` rồi tra bằng object khác có cùng nội dung. `Map` so sánh key object theo tham chiếu; hãy dùng id dạng string.",
      "Để `Map`/`Set` làm cache trong process tăng mãi không giới hạn, gây tràn bộ nhớ. Cần giới hạn kích thước hoặc TTL."
    ],
    quiz: [
      {
        q: "Thao tác nào trên array có độ phức tạp O(n)?",
        options: ["`arr[5]`", "`arr.push(x)`", "`arr.shift()`", "`arr.pop()`"],
        answer: 2,
        explain: "`shift` xóa phần tử đầu và phải dịch mọi phần tử còn lại lên một vị trí. Truy cập chỉ số, push, pop đều O(1) (push là amortized)."
      },
      {
        q: "Vì sao nên dùng `Map` thay vì object thuần để đếm số request theo IP?",
        options: ["Object thuần không lưu được giá trị kiểu số", "Map được thiết kế cho key động và không dính key đặc biệt như `__proto__`", "Map luôn nhanh hơn object gấp 10 lần ở mọi thao tác", "Object thuần không cho thêm key mới sau khi tạo"],
        answer: 1,
        explain: "Map được thiết kế cho từ điển động. Object thuần có prototype và key đặc biệt có thể gây lỗi. Không có con số tốc độ cố định nào như 10 lần."
      },
      {
        q: "Two Sum dùng hash map có độ phức tạp thời gian và bộ nhớ là?",
        options: ["O(n^2) và O(1)", "O(n) và O(n)", "O(n log n) và O(1)", "O(1) và O(n)"],
        answer: 1,
        explain: "Duyệt một lượt với tra cứu O(1) cho O(n) thời gian, đổi lại map lưu tới n phần tử nên tốn O(n) bộ nhớ."
      }
    ]
  },

  "p01.m2.t2": {
    videos: [
      { id: "egHqUFU_MVM", title: "Leetcode 146 – LRU Cache - Câu hỏi phỏng vấn tại AMAZON - DOUBLY LINKEDLIST, HASHMAP", channel: "TiCungBim DSA", lang: "vi", minutes: 23, embed: true },
      { id: "A3ZUpyrnCbM", title: "Introduction to Stacks and Queues (Data Structures & Algorithms #12)", channel: "CS Dojo", lang: "en", minutes: 16, embed: true }
    ],
    sections: [
      {
        h: "Stack và Queue",
        p: [
          "Stack là LIFO (vào sau ra trước): chỉ thao tác ở một đầu với `push` và `pop`, đều O(1). Call stack của chính JavaScript là một stack. Ứng dụng: chức năng undo, kiểm tra ngoặc hợp lệ, duyệt DFS không đệ quy, parse biểu thức.",
          "Queue là FIFO (vào trước ra trước): thêm ở cuối, lấy ở đầu. Ứng dụng: duyệt BFS, hàng đợi tác vụ, buffer xử lý theo thứ tự. Message queue như RabbitMQ hay BullMQ trên Redis cũng dựa trên ý tưởng này ở quy mô hệ thống."
        ],
        code: {
          lang: "typescript",
          file: "src/queue.ts",
          src: `// array.shift() là O(n). Queue O(1) dùng con trỏ đầu:
class Queue<T> {
  private items: (T | undefined)[] = [];
  private head = 0;
  enqueue(x: T) { this.items.push(x); }
  dequeue(): T | undefined {
    if (this.head >= this.items.length) return undefined;
    const x = this.items[this.head];
    this.items[this.head++] = undefined;           // cho GC thu hồi
    if (this.head > 1024 && this.head * 2 > this.items.length) {
      this.items = this.items.slice(this.head);    // thu gọn định kỳ
      this.head = 0;
    }
    return x;
  }
  get size() { return this.items.length - this.head; }
}`
        }
      },
      {
        h: "Linked List",
        p: [
          "Linked list là chuỗi node, mỗi node giữ giá trị và con trỏ tới node kế (doubly linked list có thêm con trỏ về node trước). Khi đã có tham chiếu tới node, thêm hoặc xóa tại đó là O(1), không phải dịch chuyển gì. Đổi lại, truy cập phần tử thứ i là O(n) vì phải đi từ đầu, và các node nằm rải rác nên kém thân thiện với CPU cache hơn array.",
          "Trong code ứng dụng JS, bạn hiếm khi cần linked list tự viết. Nhưng nó là mảnh ghép quan trọng của cấu trúc khác, tiêu biểu là LRU cache."
        ]
      },
      {
        h: "LRU cache: kết hợp hash map và danh sách có thứ tự",
        p: [
          "LRU (Least Recently Used) cache giới hạn số phần tử, khi đầy thì loại phần tử lâu nhất không được dùng. Cài đặt kinh điển là hash map cộng doubly linked list: map cho tra cứu O(1), list giữ thứ tự sử dụng để di chuyển và loại bỏ O(1).",
          "Trong JS có mẹo gọn: `Map` giữ thứ tự chèn. Khi truy cập, xóa key rồi set lại để đưa nó về cuối. Khi đầy, key đầu tiên trong `map.keys()` chính là key lâu nhất không dùng. Redis cũng có các chính sách loại bỏ kiểu LRU xấp xỉ như `allkeys-lru`."
        ],
        code: {
          lang: "typescript",
          file: "src/lru-cache.ts",
          src: `class LRUCache<K, V> {
  private map = new Map<K, V>();
  constructor(private readonly capacity: number) {}

  get(key: K): V | undefined {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key)!;
    this.map.delete(key);       // đưa về cuối = mới dùng gần nhất
    this.map.set(key, value);
    return value;
  }

  set(key: K, value: V): void {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.capacity) {
      const oldest = this.map.keys().next().value as K; // phần tử đầu = lâu nhất
      this.map.delete(oldest);
    }
  }
}`
        }
      }
    ],
    summary: [
      "Stack là LIFO (undo, DFS, kiểm tra ngoặc); Queue là FIFO (BFS, hàng đợi tác vụ).",
      "`array.shift()` là O(n); queue lớn cần cài đặt với con trỏ đầu hoặc cấu trúc chuyên dụng.",
      "Linked list thêm/xóa O(1) tại node đã biết nhưng truy cập theo chỉ số O(n).",
      "LRU cache = hash map + danh sách có thứ tự; trong JS có thể dùng tính giữ thứ tự của `Map`."
    ],
    pitfalls: [
      "Dùng `array.shift()` làm queue cho hàng trăm nghìn phần tử trong BFS, khiến thuật toán thành O(n^2).",
      "Quên cập nhật thứ tự khi `get` trong LRU, biến nó thành FIFO cache.",
      "Tự viết linked list trong code ứng dụng khi array hoặc Map đã đủ, làm code phức tạp mà không nhanh hơn."
    ],
    quiz: [
      {
        q: "Chức năng undo trong trình soạn thảo phù hợp với cấu trúc nào?",
        options: ["Queue", "Stack", "Hash Set", "Heap"],
        answer: 1,
        explain: "Undo hoàn tác thao tác gần nhất trước, đúng tính chất LIFO của stack. Queue sẽ hoàn tác thao tác cũ nhất trước."
      },
      {
        q: "LRU cache kinh điển kết hợp hai cấu trúc nào để đạt O(1) cho get và set?",
        options: ["Array và binary search", "Hash map và doubly linked list", "Stack và queue", "Heap và set"],
        answer: 1,
        explain: "Hash map cho tìm node O(1), doubly linked list cho phép di chuyển node lên đầu và xóa node cuối O(1). Binary search là O(log n), heap không cập nhật thứ tự dùng O(1)."
      },
      {
        q: "Trong cài đặt LRU bằng `Map` của JS, vì sao key đầu tiên của `map.keys()` là key cần loại bỏ?",
        options: ["Vì Map tự sắp xếp key theo thứ tự chữ cái", "Vì Map giữ thứ tự chèn và key vừa dùng được chèn lại ở cuối", "Vì Map tự đưa key ít được đọc nhất lên đầu", "Vì Map duyệt key theo giá trị hash tăng dần"],
        answer: 1,
        explain: "Map duyệt theo thứ tự chèn. Việc delete rồi set khi truy cập đẩy key vừa dùng về cuối, nên đầu danh sách là key lâu nhất không được dùng."
      }
    ]
  },

  "p01.m2.t3": {
    videos: [
      { id: "x7UXHePmCkw", title: "HEAP/PRIORITY QUEUE hoạt động như thế nào? Chìa khóa cho bài toán: Tìm số lớn thứ K", channel: "TiCungBim DSA", lang: "vi", minutes: 7, embed: true },
      { id: "K1a2Bk8NrYQ", title: "Understanding B-Trees: The Data Structure Behind Modern Databases", channel: "Spanning Tree", lang: "en", minutes: 13, embed: true }
    ],
    sections: [
      {
        h: "Tree và cách duyệt",
        p: [
          "Tree là cấu trúc phân cấp: một node gốc, mỗi node có các node con, không có chu trình. Bạn gặp tree hằng ngày: cây thư mục, DOM, cây danh mục sản phẩm, cây comment lồng nhau, AST mà TypeScript dùng để phân tích code.",
          "Có hai cách duyệt chính. DFS (theo chiều sâu) đi hết một nhánh rồi mới quay lại, gồm pre-order (node trước con), in-order (trái, node, phải, chỉ có ý nghĩa với cây nhị phân), post-order (con trước node, ví dụ tính tổng dung lượng thư mục). BFS (theo tầng) dùng queue để duyệt từng mức, hợp khi cần in cây theo cấp."
        ],
        code: {
          lang: "typescript",
          file: "src/tree.ts",
          src: `type Category = { name: string; children: Category[] };

// DFS pre-order: in cây danh mục có thụt lề
function print(node: Category, depth = 0): void {
  console.log("  ".repeat(depth) + node.name);
  for (const child of node.children) print(child, depth + 1);
}

// Post-order: đếm tổng số danh mục
function count(node: Category): number {
  return 1 + node.children.reduce((sum, c) => sum + count(c), 0);
}`
        }
      },
      {
        h: "BST và vì sao database dùng B-Tree",
        p: [
          "Binary Search Tree (BST) là cây nhị phân mà với mỗi node, mọi node trong cây con bên trái nhỏ hơn nó và mọi node trong cây con bên phải lớn hơn nó. Tìm, thêm, xóa mất O(chiều cao). Nếu cây cân bằng, chiều cao là O(log n). Nếu chèn dữ liệu đã sắp xếp vào BST thường, cây suy biến thành một đường thẳng và mọi thao tác thành O(n). Vì vậy thực tế dùng cây tự cân bằng như AVL hay Red-Black tree.",
          "Database lưu dữ liệu trên đĩa theo trang (page), mỗi lần đọc một trang là tốn kém. B-Tree (PostgreSQL dùng biến thể B+Tree cho index mặc định) cho mỗi node chứa hàng trăm key, nên cây rất thấp: vài tầng là đủ cho hàng triệu dòng, tức vài lần đọc trang. Key trong B-Tree được sắp xếp, nên index này phục vụ được cả `=`, `<`, `>`, `BETWEEN`, `ORDER BY` và tìm tiền tố (`LIKE 'abc%'`; với cột text, PostgreSQL chỉ dùng index cho phép này khi collation là `C` hoặc index tạo với `text_pattern_ops`)."
        ]
      },
      {
        h: "Heap và priority queue",
        p: [
          "Heap là cây nhị phân gần đầy đủ, lưu gọn trong mảng, đảm bảo node cha luôn nhỏ hơn (min-heap) hoặc lớn hơn (max-heap) các con. Lấy phần tử nhỏ nhất là O(1), thêm hoặc lấy ra là O(log n). Heap không sắp xếp toàn bộ, nó chỉ đảm bảo phần tử ưu tiên nhất ở đỉnh.",
          "Ứng dụng: priority queue cho job (job ưu tiên cao chạy trước), lập lịch theo thời điểm, thuật toán Dijkstra, và bài toán top-K. Tìm 10 sản phẩm bán chạy nhất trong 1 triệu dòng bằng min-heap kích thước 10 tốn O(n log k), rẻ hơn sắp xếp toàn bộ O(n log n). JS không có heap dựng sẵn, bạn tự cài hoặc dùng thư viện."
        ],
        code: {
          lang: "typescript",
          file: "src/min-heap.ts",
          src: `class MinHeap {
  private a: number[] = [];
  get size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(x: number) {
    const a = this.a; a.push(x);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p]! <= a[i]!) break;
      [a[p], a[i]] = [a[i]!, a[p]!]; i = p;
    }
  }
  pop(): number | undefined {
    const a = this.a; if (!a.length) return undefined;
    const top = a[0]!; const last = a.pop()!;
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && a[l]! < a[m]!) m = l;
        if (r < a.length && a[r]! < a[m]!) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i]!, a[m]!]; i = m;
      }
    }
    return top;
  }
}

function topK(nums: number[], k: number): number[] {
  const h = new MinHeap();
  for (const n of nums) { h.push(n); if (h.size > k) h.pop(); } // giữ k số lớn nhất
  const out: number[] = []; while (h.size) out.push(h.pop()!);
  return out.reverse();
}`
        }
      }
    ],
    summary: [
      "Tree biểu diễn dữ liệu phân cấp; duyệt bằng DFS (pre/in/post-order) hoặc BFS theo tầng.",
      "BST cân bằng cho tìm kiếm O(log n); BST không cân bằng có thể suy biến thành O(n).",
      "B-Tree có node chứa nhiều key, cây thấp, tối ưu cho đọc theo trang trên đĩa; là index mặc định của PostgreSQL.",
      "Heap cho lấy phần tử ưu tiên O(1), thêm/lấy O(log n); dùng cho priority queue và top-K."
    ],
    pitfalls: [
      "Dùng đệ quy để duyệt cây rất sâu (dữ liệu do người dùng tạo, ví dụ comment lồng nhau) có thể tràn call stack. Giới hạn độ sâu hoặc duyệt bằng stack tường minh.",
      "Nghĩ heap là mảng đã sắp xếp. Chỉ phần tử đỉnh được đảm bảo; muốn thứ tự đầy đủ phải pop lần lượt.",
      "Sắp xếp cả triệu phần tử chỉ để lấy top 10, trong khi heap kích thước k hoặc `ORDER BY ... LIMIT` có index sẽ rẻ hơn."
    ],
    quiz: [
      {
        q: "Vì sao database dùng B-Tree thay vì BST nhị phân cho index?",
        options: ["B-Tree luôn dùng ít RAM hơn BST cho cùng dữ liệu", "Node chứa nhiều key nên cây thấp, ít lần đọc trang đĩa", "BST không giữ được thứ tự nên không phục vụ `ORDER BY`", "B-Tree không bao giờ phải cân bằng lại khi thêm hay xóa"],
        answer: 1,
        explain: "Chi phí chính là đọc trang đĩa. Node rộng làm cây chỉ vài tầng. BST vẫn sắp xếp được nhưng cao hơn nhiều. B-Tree vẫn tự cân bằng khi thêm/xóa."
      },
      {
        q: "Tìm top 10 phần tử lớn nhất trong n phần tử bằng min-heap kích thước 10 có độ phức tạp là?",
        options: ["O(n log n)", "O(n log k), với k = 10", "O(n^2)", "O(k log n), với k = 10"],
        answer: 1,
        explain: "Mỗi phần tử có thể push/pop trên heap kích thước k với chi phí O(log k), tổng O(n log k). Với k = 10 cố định, gần như tuyến tính. O(k log n) sai vì vẫn phải duyệt qua cả n phần tử."
      },
      {
        q: "Tính tổng dung lượng của một thư mục (gồm mọi thư mục con) phù hợp với kiểu duyệt nào?",
        options: ["Pre-order", "Post-order", "In-order", "Binary search"],
        answer: 1,
        explain: "Cần biết dung lượng của các con trước rồi mới cộng cho node cha, đó là post-order. In-order chỉ có nghĩa với cây nhị phân."
      }
    ]
  },

  "p01.m2.t4": {
    videos: [
      { id: "yYI5bUkZBbo", title: "[CTDL và GT] BFS - Duyệt đồ thị theo chiều rộng - Tìm đường đi ngắn nhất", channel: "Học Nhanh - Code Chuẩn", lang: "vi", minutes: 8, embed: true },
      { id: "pcKY4hjDrxk", title: "5.1 Graph Traversals - BFS & DFS -Breadth First Search and Depth First Search", channel: "Abdul Bari", lang: "en", minutes: 19, embed: true }
    ],
    sections: [
      {
        h: "Graph và cách biểu diễn",
        p: [
          "Graph gồm các đỉnh (node) và cạnh (edge) nối chúng. Cạnh có thể có hướng (A follow B) hoặc vô hướng (A là bạn của B), có trọng số (khoảng cách) hoặc không. Tree là trường hợp đặc biệt của graph. Graph xuất hiện trong backend nhiều hơn bạn nghĩ: quan hệ bạn bè, phụ thuộc giữa các package, thứ tự chạy migration, luồng workflow, mạng lưới giao hàng.",
          "Cách biểu diễn phổ biến là danh sách kề (adjacency list): mỗi đỉnh giữ danh sách các đỉnh kề, tốn O(V + E) bộ nhớ, phù hợp với graph thưa. Ma trận kề tốn O(V^2), chỉ hợp với graph dày hoặc khi cần kiểm tra cạnh O(1)."
        ]
      },
      {
        h: "BFS: đường đi ngắn nhất không trọng số",
        p: [
          "BFS duyệt từ đỉnh nguồn theo từng lớp: các đỉnh cách 1 bước, rồi 2 bước. Vì vậy lần đầu tiên BFS chạm tới một đỉnh là theo đường đi ít cạnh nhất. Đây là cách tính 'bạn của bạn' mức 2 hoặc số bước tối thiểu. Với cạnh có trọng số khác nhau, cần Dijkstra (dùng heap). Luôn đánh dấu đỉnh đã thăm để không lặp vô hạn khi có chu trình. Độ phức tạp O(V + E)."
        ],
        code: {
          lang: "typescript",
          file: "src/graph.ts",
          src: `type Graph = Map<string, string[]>;

function shortestPath(g: Graph, start: string, goal: string): string[] | null {
  const prev = new Map<string, string | null>([[start, null]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {       // dùng chỉ số thay cho shift()
    const node = queue[i]!;
    if (node === goal) {
      const path: string[] = [];
      for (let cur: string | null = goal; cur !== null; cur = prev.get(cur) ?? null) path.push(cur);
      return path.reverse();
    }
    for (const next of g.get(node) ?? []) {
      if (!prev.has(next)) { prev.set(next, node); queue.push(next); }
    }
  }
  return null;
}

const g: Graph = new Map([["A", ["B", "C"]], ["B", ["D"]], ["C", ["D"]], ["D", []]]);
console.log(shortestPath(g, "A", "D")); // ["A", "B", "D"]`
        }
      },
      {
        h: "DFS và phát hiện chu trình",
        p: [
          "DFS đi sâu theo một nhánh tới cùng rồi quay lui. Nó hợp cho việc liệt kê mọi đường đi, tìm thành phần liên thông, và đặc biệt là phát hiện chu trình trong graph có hướng.",
          "Kỹ thuật tô ba màu: trắng (chưa thăm), xám (đang nằm trên đường DFS hiện tại), đen (đã xong). Gặp lại một đỉnh xám nghĩa là có cạnh quay ngược, tức có chu trình. Ứng dụng thực tế: phát hiện phụ thuộc vòng giữa các module hay các job, và topological sort để tìm thứ tự chạy hợp lệ. Graph có chu trình thì không có thứ tự như vậy."
        ],
        code: {
          lang: "typescript",
          file: "src/cycle.ts",
          src: `function hasCycle(g: Map<string, string[]>): boolean {
  const state = new Map<string, "visiting" | "done">();
  const visit = (n: string): boolean => {
    if (state.get(n) === "visiting") return true;  // gặp đỉnh xám: có chu trình
    if (state.get(n) === "done") return false;
    state.set(n, "visiting");
    for (const next of g.get(n) ?? []) if (visit(next)) return true;
    state.set(n, "done");
    return false;
  };
  return [...g.keys()].some((n) => visit(n));
}

// job "deploy" cần "build", "build" cần "test", "test" cần "deploy" -> vòng
console.log(hasCycle(new Map([["deploy", ["build"]], ["build", ["test"]], ["test", ["deploy"]]]))); // true`
        }
      }
    ],
    summary: [
      "Graph mô hình quan hệ giữa các thực thể; biểu diễn bằng danh sách kề cho graph thưa.",
      "BFS dùng queue, cho đường đi ít cạnh nhất trong graph không trọng số, O(V + E).",
      "DFS dùng đệ quy hoặc stack; tô ba màu để phát hiện chu trình trong graph có hướng.",
      "Luôn đánh dấu đỉnh đã thăm để tránh lặp vô hạn."
    ],
    pitfalls: [
      "Quên đánh dấu visited, dẫn tới vòng lặp vô hạn khi graph có chu trình.",
      "Đánh dấu visited khi lấy ra khỏi queue thay vì khi đưa vào, khiến một đỉnh bị thêm vào queue nhiều lần.",
      "Dùng BFS cho graph có trọng số khác nhau rồi tưởng là đường ngắn nhất. Cần Dijkstra."
    ],
    quiz: [
      {
        q: "Tìm số bước kết bạn ít nhất giữa hai người dùng nên dùng thuật toán nào?",
        options: ["DFS", "BFS", "Binary search", "Merge sort"],
        answer: 1,
        explain: "Cạnh không trọng số, BFS duyệt theo lớp nên lần đầu gặp đích là đường ít bước nhất. DFS có thể tìm ra đường dài hơn trước."
      },
      {
        q: "Trong phát hiện chu trình bằng DFS ba màu, gặp một đỉnh đang ở trạng thái 'visiting' nghĩa là gì?",
        options: ["Đỉnh đó cô lập, không có cạnh nào đi vào", "Có cạnh quay về đỉnh đang trên đường đi, tức có chu trình", "Graph là vô hướng nên phải chuyển sang BFS", "DFS đã duyệt xong toàn bộ nhánh của đỉnh đó"],
        answer: 1,
        explain: "'Visiting' nghĩa là đỉnh đang nằm trên đường DFS hiện tại. Quay lại nó là đi thành vòng. Đỉnh 'done' thì không tạo chu trình."
      },
      {
        q: "Danh sách kề tốn bao nhiêu bộ nhớ cho graph có V đỉnh, E cạnh?",
        options: ["O(V^2)", "O(V + E)", "O(E^2)", "O(1)"],
        answer: 1,
        explain: "Mỗi đỉnh có một danh sách, tổng độ dài các danh sách tỉ lệ với số cạnh. O(V^2) là của ma trận kề."
      }
    ]
  },

  "p01.m2.t5": {
    videos: [
      { id: "6D1Ob8PqOKA", title: "Tất Tần Tật Về Các Thuật Toán Sắp Xếp Trong 20 Phút (Python Visualization)", channel: "Ruồi IT", lang: "vi", minutes: 19, embed: true },
      { id: "G2_Lu93By7Y", title: "BINARY SEARCH là gì? Giải thích dễ hiểu qua bài Koko Eating Bananas | Leetcode 875", channel: "TiCungBim DSA", lang: "vi", minutes: 10, embed: true }
    ],
    sections: [
      {
        h: "Merge sort và quick sort",
        p: [
          "Merge sort chia đôi mảng, sắp xếp đệ quy từng nửa, rồi trộn hai nửa đã sắp xếp. Luôn O(n log n) ở mọi trường hợp, ổn định (giữ thứ tự tương đối của phần tử bằng nhau), nhưng cần O(n) bộ nhớ phụ.",
          "Quick sort chọn một pivot, chia mảng thành phần nhỏ hơn và lớn hơn pivot, rồi đệ quy. Trung bình O(n log n) và thường rất nhanh thực tế vì sắp xếp tại chỗ, nhưng worst case O(n^2) khi pivot chọn tệ, ví dụ luôn lấy phần tử đầu với mảng đã sắp xếp. Chọn pivot ngẫu nhiên giảm rủi ro này.",
          "`Array.prototype.sort` của V8 dùng TimSort: lai giữa merge sort và insertion sort, O(n log n) và ổn định. Chuẩn ECMAScript yêu cầu `sort` phải ổn định từ ES2019. Lưu ý mặc định `sort` so sánh dạng chuỗi, `[10, 9, 1].sort()` cho `[1, 10, 9]`, nên luôn truyền hàm so sánh."
        ]
      },
      {
        h: "Binary search",
        p: [
          "Binary search tìm trong mảng đã sắp xếp bằng cách so với phần tử giữa rồi loại bỏ một nửa, O(log n). Tìm trong 1 tỷ phần tử chỉ cần khoảng 30 lần so sánh. Đây cũng là cách B-Tree index thu hẹp phạm vi tìm kiếm.",
          "Bạn nên viết dạng tìm cận: tìm vị trí đầu tiên thỏa điều kiện. Dạng này vừa trả lời 'có tồn tại không', vừa cho vị trí chèn."
        ],
        code: {
          lang: "typescript",
          file: "src/binary-search.ts",
          src: `// Vị trí đầu tiên có arr[i] >= target (lower bound)
function lowerBound(arr: number[], target: number): number {
  let lo = 0, hi = arr.length;          // khoảng [lo, hi)
  while (lo < hi) {
    const mid = lo + ((hi - lo) >> 1);
    if (arr[mid]! < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

console.log(lowerBound([1, 3, 5, 7], 5)); // 2
console.log(lowerBound([1, 3, 5, 7], 6)); // 3 (vị trí chèn)
console.log([10, 9, 1].sort((a, b) => a - b)); // [1, 9, 10]`
        }
      },
      {
        h: "Binary search trên đáp án",
        p: [
          "Khi đáp án là một con số nằm trong khoảng xác định, và có tính đơn điệu (nếu x thỏa thì mọi giá trị lớn hơn x cũng thỏa), bạn có thể binary search trực tiếp trên đáp án thay vì trên mảng.",
          "Ví dụ: có `n` kiện hàng với khối lượng cho trước, phải chở theo đúng thứ tự trong tối đa `d` ngày; mỗi ngày xe chở được tổng khối lượng tối đa `c`. Tìm `c` nhỏ nhất. Với mỗi `c`, kiểm tra xem có chở xong trong `d` ngày không mất O(n) (chất hàng tham lam, đầy thì sang ngày mới). Nếu `c` chở kịp thì mọi `c` lớn hơn cũng kịp, đó là tính đơn điệu. Tìm `c` bằng binary search trong khoảng từ kiện nặng nhất tới tổng khối lượng `S`, tổng cộng O(n log S). Dạng bài này xuất hiện nhiều trên LeetCode (Koko Eating Bananas, Capacity To Ship Packages Within D Days)."
        ],
        code: {
          lang: "typescript",
          file: "src/ship-capacity.ts",
          src: `function minCapacity(weights: number[], days: number): number {
  const canShip = (cap: number) => {
    let need = 1, load = 0;
    for (const w of weights) {
      if (load + w > cap) { need++; load = 0; }
      load += w;
    }
    return need <= days;
  };
  let lo = Math.max(...weights), hi = weights.reduce((a, b) => a + b, 0);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (canShip(mid)) hi = mid; else lo = mid + 1;
  }
  return lo;
}

console.log(minCapacity([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5)); // 15`
        }
      }
    ],
    summary: [
      "Merge sort luôn O(n log n) và ổn định, cần O(n) bộ nhớ; quick sort nhanh trung bình nhưng worst case O(n^2).",
      "`Array.prototype.sort` ổn định nhưng mặc định so sánh chuỗi; luôn truyền hàm so sánh cho số.",
      "Binary search O(log n) trên dữ liệu đã sắp xếp; viết dạng lower bound để tránh lỗi biên.",
      "Binary search trên đáp án áp dụng khi điều kiện kiểm tra có tính đơn điệu."
    ],
    pitfalls: [
      "Gọi `nums.sort()` không có hàm so sánh với mảng số, cho kết quả sai thứ tự.",
      "Sai biên trong binary search (dùng `<=` hay `<`, `mid` hay `mid + 1`) gây vòng lặp vô hạn. Chọn một quy ước khoảng như `[lo, hi)` và giữ nhất quán.",
      "Binary search trên mảng chưa sắp xếp, cho kết quả sai mà không báo lỗi."
    ],
    quiz: [
      {
        q: "`[10, 9, 1].sort()` trả về gì?",
        options: ["`[1, 9, 10]`", "`[1, 10, 9]`", "`[10, 9, 1]`", "Ném lỗi"],
        answer: 1,
        explain: "Không có hàm so sánh, `sort` chuyển phần tử thành chuỗi và so sánh theo thứ tự chuỗi: '1' < '10' < '9'."
      },
      {
        q: "Khi nào quick sort rơi vào worst case O(n^2)?",
        options: ["Khi mảng đầu vào chỉ có dưới 10 phần tử", "Khi pivot liên tục là phần tử nhỏ nhất hoặc lớn nhất", "Khi pivot được chọn ngẫu nhiên ở mỗi lần chia", "Khi mảng đầu vào đã được xáo trộn ngẫu nhiên"],
        answer: 1,
        explain: "Pivot tệ (ví dụ luôn lấy phần tử đầu của mảng đã sắp xếp) làm mỗi lần chia chỉ bớt đi một phần tử, cho n tầng đệ quy mỗi tầng O(n). Pivot ngẫu nhiên hoặc đầu vào ngẫu nhiên khiến trường hợp này cực kỳ khó xảy ra."
      },
      {
        q: "Điều kiện để áp dụng binary search trên đáp án là gì?",
        options: ["Mảng đầu vào đã sắp xếp", "Hàm kiểm tra có tính đơn điệu trên miền đáp án", "Đáp án là số nguyên tố", "Đầu vào có ít hơn 1000 phần tử"],
        answer: 1,
        explain: "Tính đơn điệu (thỏa ở x thì thỏa ở mọi giá trị lớn hơn) cho phép loại bỏ một nửa miền mỗi bước. Mảng đầu vào không cần sắp xếp, như ví dụ ship capacity."
      }
    ]
  },

  "p01.m2.t6": {
    videos: [
      { id: "E0lYuQan_OU", title: "SLIDING WINDOW - CỬA SỔ TRƯỢT là gì? Giải thích cách ứng dụng", channel: "TiCungBim DSA", lang: "vi", minutes: 6, embed: true },
      { id: "9d0BrYIFSf0", title: "Làm Chủ Quy Hoạch Động Trong 15 Phút", channel: "Học Giải Thuật Cùng HPN", lang: "vi", minutes: 15, embed: true }
    ],
    sections: [
      {
        h: "Two pointers và sliding window",
        p: [
          "Two pointers dùng hai chỉ số di chuyển trên mảng thay cho hai vòng lặp lồng nhau. Dạng phổ biến: hai con trỏ từ hai đầu tiến vào giữa trên mảng đã sắp xếp (tìm cặp có tổng bằng target), hoặc con trỏ chậm và nhanh (loại trùng tại chỗ, tìm chu trình trong linked list).",
          "Sliding window là biến thể cho bài toán về đoạn con liên tiếp: mở rộng cửa sổ bên phải, thu hẹp bên trái khi vi phạm điều kiện. Mỗi phần tử vào và ra khỏi cửa sổ tối đa một lần nên tổng là O(n). Ý tưởng này chính là nền của rate limiter sliding window: đếm số request trong 60 giây gần nhất."
        ],
        code: {
          lang: "typescript",
          file: "src/window.ts",
          src: `// Độ dài chuỗi con dài nhất không có ký tự lặp
function longestUnique(s: string): number {
  const lastSeen = new Map<string, number>();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right]!;
    const prev = lastSeen.get(ch);
    if (prev !== undefined && prev >= left) left = prev + 1; // thu hẹp cửa sổ
    lastSeen.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}
console.log(longestUnique("abcabcbb")); // 3`
        }
      },
      {
        h: "Prefix sum",
        p: [
          "Prefix sum tính trước `prefix[i]` là tổng i phần tử đầu tiên. Sau đó tổng của mọi đoạn `[l, r)` là `prefix[r] - prefix[l]`, trả lời trong O(1). Tốn O(n) để chuẩn bị, rồi mỗi truy vấn O(1). Trong báo cáo, bạn làm điều tương tự khi tính doanh thu lũy kế để trả lời nhanh doanh thu của mọi khoảng ngày. Kết hợp prefix sum với hash map giải được bài đếm số đoạn con có tổng bằng k trong O(n)."
        ]
      },
      {
        h: "Đệ quy, backtracking và DP cơ bản",
        p: [
          "Đệ quy giải bài toán bằng cách gọi lại chính nó trên bài toán nhỏ hơn, cần điều kiện dừng rõ ràng. Backtracking là đệ quy thử từng lựa chọn, nếu đi vào ngõ cụt thì hoàn tác và thử lựa chọn khác. Dùng để sinh mọi tổ hợp, hoán vị, giải sudoku. Độ phức tạp thường là hàm mũ nên cần cắt nhánh sớm.",
          "Dynamic programming (DP) áp dụng khi bài toán có các bài toán con chồng lấp: cùng một bài toán con được tính đi tính lại. Lưu kết quả lại (memoization, từ trên xuống) hoặc điền bảng từ nhỏ đến lớn (tabulation, từ dưới lên). Fibonacci đệ quy ngây thơ là O(2^n), có lưu kết quả thành O(n). Quy trình giải DP: xác định trạng thái, công thức chuyển trạng thái, trường hợp cơ sở, rồi thứ tự tính."
        ],
        code: {
          lang: "typescript",
          file: "src/dp.ts",
          src: `// Số cách leo n bậc thang, mỗi lần 1 hoặc 2 bậc (tabulation, O(n) thời gian, O(1) bộ nhớ)
function climbStairs(n: number): number {
  let a = 1, b = 1;             // ways(0), ways(1)
  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
  return b;
}

// Backtracking: sinh mọi tập con
function subsets<T>(items: T[]): T[][] {
  const out: T[][] = [];
  const path: T[] = [];
  const go = (i: number) => {
    if (i === items.length) { out.push([...path]); return; }
    go(i + 1);                  // không chọn items[i]
    path.push(items[i]!);       // chọn
    go(i + 1);
    path.pop();                 // hoàn tác
  };
  go(0);
  return out;
}
console.log(climbStairs(5), subsets([1, 2]).length); // 8 4`
        }
      }
    ],
    summary: [
      "Two pointers và sliding window biến nhiều bài O(n^2) thành O(n).",
      "Prefix sum chuẩn bị O(n) để trả lời tổng đoạn bất kỳ trong O(1).",
      "Backtracking thử và hoàn tác lựa chọn; thường là hàm mũ nên cần cắt nhánh.",
      "DP dùng khi có bài toán con chồng lấp: memoization từ trên xuống hoặc tabulation từ dưới lên."
    ],
    pitfalls: [
      "Quên hoàn tác (`path.pop()`) trong backtracking, khiến trạng thái rò rỉ sang nhánh khác.",
      "Push trực tiếp `path` vào kết quả thay vì bản sao `[...path]`, cuối cùng mọi phần tử kết quả là cùng một mảng rỗng.",
      "Học thuộc lời giải thay vì nhận diện dạng bài. Hãy ghi lại dấu hiệu: đoạn liên tiếp thì nghĩ sliding window, tổng đoạn thì prefix sum, bài toán con lặp lại thì DP."
    ],
    quiz: [
      {
        q: "Bài 'tìm đoạn con liên tiếp dài nhất có tổng không vượt quá k' (các số dương) hợp với kỹ thuật nào?",
        options: ["Backtracking", "Sliding window", "Binary search trên mảng chưa sắp xếp", "DFS"],
        answer: 1,
        explain: "Đoạn liên tiếp và điều kiện đơn điệu khi mở rộng hoặc thu hẹp là dấu hiệu của sliding window, cho O(n). Backtracking thử mọi tổ hợp là quá tốn kém."
      },
      {
        q: "Với mảng prefix sum `p`, tổng các phần tử từ chỉ số l tới r - 1 là?",
        options: ["`p[r] + p[l]`", "`p[r] - p[l]`", "`p[r - l]`", "`p[l] - p[r]`"],
        answer: 1,
        explain: "`p[r]` là tổng r phần tử đầu, `p[l]` là tổng l phần tử đầu. Hiệu của chúng chính là tổng đoạn `[l, r)`."
      },
      {
        q: "Dấu hiệu nào cho thấy bài toán nên dùng dynamic programming?",
        options: ["Dữ liệu đầu vào đã được sắp xếp tăng dần", "Cùng một bài toán con bị tính đi tính lại", "Cần duyệt graph theo từng tầng khoảng cách", "Cần tìm đoạn con liên tiếp thỏa điều kiện"],
        answer: 1,
        explain: "DP tiết kiệm bằng cách lưu kết quả bài toán con để không tính lại. Dữ liệu sắp xếp gợi ý binary search, duyệt theo tầng gợi ý BFS, đoạn con liên tiếp gợi ý sliding window."
      }
    ]
  },

  "p01.m3.t0": {
    videos: [
      { id: "qwPvkhemvHA", title: "Tất Tần Tật Về Lập Trình Hướng Đối Tượng (OOP Java) Trong 15 Phút", channel: "Ruồi IT", lang: "vi", minutes: 17, embed: true },
      { id: "hxGOiiR9ZKg", title: "The Flaws of Inheritance", channel: "CodeAesthetic", lang: "en", minutes: 10, embed: true }
    ],
    sections: [
      {
        h: "Bốn trụ cột của OOP",
        list: [
          "Encapsulation (đóng gói): giấu trạng thái bên trong, chỉ cho thay đổi qua method có kiểm soát. Một `Order` không cho sửa `status` tùy ý mà chỉ qua `pay()`, `cancel()` với các kiểm tra hợp lệ.",
          "Abstraction (trừu tượng hóa): lộ ra giao diện đơn giản, giấu chi tiết cài đặt. Service chỉ cần biết `PaymentGateway.charge()`, không cần biết bên trong gọi API nào.",
          "Inheritance (kế thừa): lớp con thừa hưởng thuộc tính và hành vi của lớp cha.",
          "Polymorphism (đa hình): cùng một lời gọi, mỗi đối tượng xử lý theo cách riêng. Code gọi `notifier.send()` không quan tâm đó là email hay SMS."
        ],
        p: [
          "Trong TypeScript, `private` và `protected` chỉ được kiểm tra lúc biên dịch. Muốn đóng gói thật sự lúc chạy, dùng private field của JavaScript với tiền tố `#`."
        ]
      },
      {
        h: "Vấn đề của kế thừa sâu",
        p: [
          "Kế thừa tạo liên kết chặt nhất giữa hai lớp: lớp con phụ thuộc vào chi tiết của lớp cha. Sửa lớp cha có thể làm hỏng lớp con một cách bất ngờ (vấn đề fragile base class). Cây kế thừa sâu như `BaseService > CrudService > AuditedCrudService > UserService` khiến việc hiểu một method phải lần qua nhiều tầng.",
          "Kế thừa còn buộc bạn phân loại theo một trục duy nhất. Nếu có `EmailNotifier` và `RetryingNotifier`, vậy email có retry là lớp con của cái nào? Số lớp sẽ bùng nổ theo tổ hợp tính năng."
        ]
      },
      {
        h: "Ưu tiên composition",
        p: [
          "Composition nghĩa là một đối tượng chứa các đối tượng khác và ủy quyền công việc cho chúng (quan hệ 'có một' thay vì 'là một'). Các mảnh ghép nhỏ, độc lập, thay thế và test riêng được. Tổ hợp tính năng chỉ là ghép các mảnh lại với nhau.",
          "Kế thừa vẫn hợp lý khi quan hệ 'là một' thật sự rõ ràng và ổn định, ví dụ các lớp lỗi `NotFoundError extends AppError`, hay lớp cơ sở mà framework yêu cầu. Còn lại, hãy nghĩ tới interface cộng composition trước."
        ],
        code: {
          lang: "typescript",
          file: "src/notifications/notifier.ts",
          src: `interface Notifier {
  send(to: string, message: string): Promise<void>;
}

class EmailNotifier implements Notifier {
  async send(to: string, message: string) { console.log("email", to, message); }
}

// Thêm retry bằng composition: bọc bất kỳ Notifier nào
class RetryingNotifier implements Notifier {
  constructor(private readonly inner: Notifier, private readonly attempts = 3) {}
  async send(to: string, message: string) {
    for (let i = 1; ; i++) {
      try { return await this.inner.send(to, message); }
      catch (err) { if (i >= this.attempts) throw err; }
    }
  }
}

class Order {
  #status: "pending" | "paid" | "cancelled" = "pending"; // đóng gói thật lúc chạy
  get status() { return this.#status; }
  pay() {
    if (this.#status !== "pending") throw new Error("Không thể thanh toán");
    this.#status = "paid";
  }
}

const notifier: Notifier = new RetryingNotifier(new EmailNotifier());`
        }
      }
    ],
    summary: [
      "OOP có bốn trụ cột: đóng gói, trừu tượng hóa, kế thừa, đa hình.",
      "Kế thừa sâu tạo liên kết chặt và bùng nổ tổ hợp lớp.",
      "Composition ghép các đối tượng nhỏ qua interface, dễ thay thế và dễ test.",
      "`#field` đóng gói thật lúc chạy; `private` của TS chỉ kiểm tra lúc biên dịch."
    ],
    pitfalls: [
      "Tạo `BaseService` chung cho mọi thứ rồi nhồi method vào, khiến mọi service phụ thuộc vào một lớp khổng lồ.",
      "Để thuộc tính public cho phép code bên ngoài đổi trạng thái tùy ý, phá vỡ quy tắc nghiệp vụ. Hãy thay đổi trạng thái qua method có kiểm tra.",
      "Dùng kế thừa chỉ để tái sử dụng vài hàm tiện ích. Tách chúng thành hàm hoặc đối tượng riêng rồi dùng composition."
    ],
    quiz: [
      {
        q: "Vì sao 'ưu tiên composition hơn inheritance'?",
        options: ["Vì gọi method qua đối tượng con nhanh hơn qua prototype", "Vì các mảnh ghép lỏng, kết hợp tính năng mà không bùng nổ số lớp", "Vì TypeScript chỉ hỗ trợ kế thừa một tầng", "Vì kế thừa không hỗ trợ đa hình trong JavaScript"],
        answer: 1,
        explain: "Composition cho phép thay thế và kết hợp từng mảnh độc lập. Tốc độ không phải lý do chính, TS hỗ trợ kế thừa đầy đủ, và kế thừa vẫn có đa hình."
      },
      {
        q: "Khác biệt giữa `private x` của TypeScript và `#x` của JavaScript là gì?",
        options: ["Hai cách giống hệt nhau, chỉ khác cú pháp", "`private` chỉ kiểm tra lúc biên dịch, `#x` được bảo vệ lúc chạy", "`#x` chỉ khai báo được trong interface, không dùng trong class", "`private` được engine bảo vệ lúc chạy, `#x` thì không"],
        answer: 1,
        explain: "Modifier `private` bị xóa khi biên dịch, code JS bên ngoài vẫn truy cập được. `#x` được engine bảo vệ, truy cập từ ngoài class là lỗi cú pháp."
      },
      {
        q: "`RetryingNotifier` nhận một `Notifier` khác trong constructor. Đây là ví dụ của điều gì?",
        options: ["Kế thừa: lớp con mở rộng hành vi của lớp cha", "Composition: thêm hành vi bằng cách bọc một đối tượng khác", "Singleton: đảm bảo chỉ có một Notifier trong process", "Factory: chọn cài đặt Notifier theo cấu hình"],
        answer: 1,
        explain: "`RetryingNotifier` chứa và ủy quyền cho một Notifier khác, thêm logic retry mà không kế thừa. Nó cũng dùng được cho SMS hay push notifier."
      }
    ]
  },

  "p01.m3.t1": {
    videos: [
      { id: "_dTJeiticT8", title: "SA - SOLID và ứng dụng thực tế", channel: "Việt Trần", lang: "vi", minutes: 17, embed: true }
    ],
    sections: [
      {
        h: "SOLID là gì",
        list: [
          "S - Single Responsibility: mỗi module chỉ có một lý do để thay đổi.",
          "O - Open/Closed: mở để mở rộng, đóng để sửa đổi. Thêm tính năng bằng cách thêm code mới, không sửa code đang chạy ổn.",
          "L - Liskov Substitution: lớp con thay được lớp cha mà không làm sai hành vi. Nếu `ReadonlyRepository` kế thừa (hoặc cài đặt) `Repository` nhưng ném lỗi khi gọi `save()`, code đang dùng `Repository` sẽ vỡ khi nhận nó, tức vi phạm LSP.",
          "I - Interface Segregation: nhiều interface nhỏ, chuyên biệt tốt hơn một interface to. Đừng bắt client phụ thuộc method nó không dùng.",
          "D - Dependency Inversion: module cấp cao không phụ thuộc module cấp thấp; cả hai phụ thuộc vào abstraction."
        ],
        p: [
          "Trong năm nguyên tắc, SRP và DIP có ảnh hưởng lớn nhất tới cách bạn tổ chức một dự án backend."
        ]
      },
      {
        h: "SRP: một lý do để thay đổi",
        p: [
          "'Một trách nhiệm' không có nghĩa là 'một hàm'. Nó nghĩa là module đó chỉ phục vụ một nhóm lý do thay đổi. Một controller vừa parse request, vừa tính giá, vừa viết SQL, vừa gửi email sẽ phải sửa khi đổi format API, khi đổi chính sách giá, khi đổi database, khi đổi template email. Bốn lý do, bốn nguy cơ làm hỏng nhau.",
          "Kiến trúc layered tách đúng theo các lý do đó: controller lo HTTP, service lo nghiệp vụ, repository lo lưu trữ, và các adapter lo tích hợp bên ngoài như gửi mail hay thanh toán."
        ]
      },
      {
        h: "DIP: nền tảng của hexagonal architecture",
        p: [
          "Nếu `OrderService` gọi thẳng `new PostgresOrderRepository()`, logic nghiệp vụ bị dính chặt vào PostgreSQL. Muốn test phải có database thật. DIP đảo chiều: service định nghĩa interface nó cần (port), và phần hạ tầng cài đặt interface đó (adapter). Phụ thuộc trong mã nguồn giờ trỏ vào lõi nghiệp vụ, không trỏ ra ngoài.",
          "Đó chính là ý tưởng của hexagonal architecture (ports and adapters) và clean architecture: lõi domain không import gì từ framework hay database. Đổi Postgres sang một kho khác, hay thay bằng bản in-memory để test, không phải sửa service."
        ],
        code: {
          lang: "typescript",
          file: "src/orders/order.service.ts",
          src: `// Port: do lõi nghiệp vụ định nghĩa
export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  save(order: Order): Promise<void>;
}
export interface PaymentGateway {
  charge(orderId: string, amount: number): Promise<{ transactionId: string }>;
}
export type Order = { id: string; amount: number; status: "pending" | "paid" };

// Service chỉ phụ thuộc abstraction
export class OrderService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly payments: PaymentGateway,
  ) {}

  async pay(orderId: string): Promise<Order> {
    const order = await this.orders.findById(orderId);
    if (!order) throw new Error("Order not found");
    if (order.status === "paid") return order;          // idempotent
    await this.payments.charge(order.id, order.amount);
    const paid = { ...order, status: "paid" as const };
    await this.orders.save(paid);
    return paid;
  }
}
// Adapter PostgresOrderRepository, StripePaymentGateway nằm ở tầng infrastructure`
        }
      }
    ],
    summary: [
      "SOLID gồm SRP, OCP, LSP, ISP, DIP; SRP và DIP quan trọng nhất cho kiến trúc backend.",
      "SRP: mỗi module chỉ có một nhóm lý do để thay đổi; layered architecture tách theo các lý do đó.",
      "DIP: nghiệp vụ định nghĩa interface (port), hạ tầng cài đặt (adapter).",
      "Nhờ DIP, service test được với bản giả mà không cần database hay API thật."
    ],
    pitfalls: [
      "Hiểu SRP thành 'mỗi class một method', tạo ra hàng trăm lớp vụn vặt khó theo dõi.",
      "Tạo interface cho mọi thứ dù chỉ có một cài đặt và không cần thay thế khi test. Abstraction có chi phí, hãy dùng ở ranh giới với hạ tầng.",
      "Đặt interface repository trong thư mục infrastructure cạnh cài đặt Postgres, làm phụ thuộc vẫn trỏ ra ngoài. Port thuộc về lõi nghiệp vụ."
    ],
    quiz: [
      {
        q: "Một class vừa validate request, tính thuế, ghi database và gửi email vi phạm nguyên tắc nào rõ nhất?",
        options: ["Liskov Substitution", "Single Responsibility", "Interface Segregation", "Open/Closed"],
        answer: 1,
        explain: "Class có nhiều lý do thay đổi độc lập (API, luật thuế, database, email), đúng là vi phạm SRP."
      },
      {
        q: "Theo DIP, interface `OrderRepository` nên do ai định nghĩa?",
        options: ["Thư viện ORM", "Tầng nghiệp vụ, nơi sử dụng nó", "Database", "Controller"],
        answer: 1,
        explain: "Module cấp cao định nghĩa abstraction theo nhu cầu của mình, hạ tầng cài đặt theo. Nhờ vậy phụ thuộc trỏ vào lõi nghiệp vụ."
      },
      {
        q: "Lợi ích trực tiếp nhất của việc `OrderService` nhận `PaymentGateway` qua constructor là gì?",
        options: ["Lời gọi thanh toán nhanh hơn vì bỏ qua một tầng", "Thay được bằng bản giả khi test mà không sửa service", "Service không còn phải xử lý lỗi thanh toán", "Constructor tự động retry khi gateway lỗi"],
        answer: 1,
        explain: "Service chỉ biết interface, nên truyền vào cài đặt nào cũng được: bản giả khi test, Stripe hay nhà cung cấp khác khi chạy thật."
      }
    ]
  },

  "p01.m3.t2": {
    videos: [
      { id: "tAuRQs_d9F8", title: "8 Design Patterns EVERY Developer Should Know", channel: "NeetCode", lang: "en", minutes: 10, embed: true },
      { id: "eiWnblyjw58", title: "Nhập môn Design Pattern siêu tốc trong 10 phút", channel: "Phạm Huy Hoàng", lang: "vi", minutes: 10, embed: true }
    ],
    sections: [
      {
        h: "Design pattern là gì và vì sao học",
        p: [
          "Design pattern là lời giải đã được đặt tên cho các vấn đề thiết kế lặp đi lặp lại. Giá trị lớn nhất của nó là từ vựng chung: nói 'bọc bằng một Adapter' là cả team hiểu ngay cấu trúc. Hãy học để nhận ra vấn đề, không phải để nhồi pattern vào mọi chỗ."
        ],
        list: [
          "Factory: gom logic tạo đối tượng vào một chỗ, trả về đúng cài đặt theo điều kiện. Ví dụ tạo storage client theo biến môi trường (S3 hay local disk).",
          "Strategy: đóng gói một họ thuật toán thay thế được cho nhau sau cùng interface. Ví dụ các cách tính phí vận chuyển.",
          "Observer: đối tượng phát sự kiện, nhiều bên đăng ký lắng nghe. `EventEmitter` của Node là ví dụ; ở quy mô hệ thống là pub/sub.",
          "Adapter: chuyển interface của thư viện bên ngoài về interface hệ thống của bạn cần.",
          "Decorator: bọc đối tượng để thêm hành vi (cache, log, retry) mà giữ nguyên interface.",
          "Singleton: chỉ một instance trong process, như connection pool. Trong Node, module được cache nên export một instance là đủ. DI container quản lý singleton tốt hơn biến global.",
          "Repository: trừu tượng hóa việc truy cập dữ liệu thành các thao tác theo nghiệp vụ như `findActiveByEmail`."
        ]
      },
      {
        h: "Strategy: tính phí vận chuyển",
        p: [
          "Khi thấy chuỗi `if/else` hay `switch` chọn cách tính toán theo loại và danh sách loại tăng dần, đó là dấu hiệu cần Strategy. Mỗi cách tính là một đối tượng riêng, test riêng. Thêm hãng vận chuyển mới là thêm một strategy và đăng ký vào map, không sửa code cũ (đúng tinh thần Open/Closed)."
        ],
        code: {
          lang: "typescript",
          file: "src/shipping/shipping.ts",
          src: `interface ShippingStrategy {
  calculate(weightKg: number, distanceKm: number): number; // VND
}

const standard: ShippingStrategy = {
  calculate: (w, d) => 15_000 + Math.ceil(w) * 5_000 + Math.ceil(d / 10) * 2_000,
};
const express: ShippingStrategy = {
  calculate: (w, d) => 2 * standard.calculate(w, d),
};
const freeOverThreshold = (inner: ShippingStrategy, orderTotal: number): ShippingStrategy => ({
  calculate: (w, d) => (orderTotal >= 500_000 ? 0 : inner.calculate(w, d)),
});

const strategies = { standard, express } satisfies Record<string, ShippingStrategy>;
type Method = keyof typeof strategies;

function shippingFee(method: Method, weightKg: number, distanceKm: number, total: number) {
  return freeOverThreshold(strategies[method], total).calculate(weightKg, distanceKm);
}

console.log(shippingFee("standard", 1.2, 25, 200_000)); // 31000`
        }
      },
      {
        h: "Adapter và Decorator trong thực tế",
        p: [
          "Adapter bảo vệ code của bạn khỏi thư viện bên ngoài. Thay vì gọi SDK của nhà cung cấp email ở hàng chục chỗ, bạn viết một `MailerAdapter` cài interface `Mailer` của mình. Đổi nhà cung cấp chỉ phải viết adapter mới.",
          "Decorator thêm hành vi cắt ngang. Một `CachedUserRepository` cài cùng interface với `UserRepository`, kiểm tra Redis trước rồi mới gọi repository thật. Lưu ý: decorator pattern khác với cú pháp decorator `@Injectable()` của TypeScript/NestJS, dù ý tưởng gần nhau."
        ]
      }
    ],
    summary: [
      "Pattern là từ vựng chung cho lời giải của vấn đề thiết kế lặp lại.",
      "Strategy thay chuỗi if/else chọn thuật toán; thêm biến thể không phải sửa code cũ.",
      "Adapter cô lập thư viện bên ngoài; Decorator thêm cache, log, retry mà giữ nguyên interface.",
      "Singleton trong Node thường chỉ là một instance được export hoặc do DI container quản lý."
    ],
    pitfalls: [
      "Áp pattern khi chưa có vấn đề: tạo Factory, Strategy cho logic chỉ có một biến thể. Hãy đợi tới khi thấy sự lặp lại.",
      "Dùng Singleton kiểu biến global có trạng thái thay đổi được, gây phụ thuộc ẩn và test chạy ảnh hưởng lẫn nhau.",
      "Để type của SDK bên ngoài lan khắp codebase, nên khi đổi nhà cung cấp phải sửa mọi nơi. Adapter nên trả về kiểu của bạn."
    ],
    quiz: [
      {
        q: "Bạn có `switch` 6 nhánh chọn cách tính giảm giá và danh sách này thường xuyên thay đổi. Pattern nào phù hợp?",
        options: ["Singleton", "Strategy", "Observer", "Adapter"],
        answer: 1,
        explain: "Strategy đóng gói mỗi thuật toán thành một đối tượng cùng interface, thêm hoặc bớt không phải sửa code gọi."
      },
      {
        q: "`CachedUserRepository` cài cùng interface với repository thật và kiểm tra cache trước khi gọi nó. Đây là pattern nào?",
        options: ["Factory", "Decorator", "Adapter", "Observer"],
        answer: 1,
        explain: "Decorator bọc đối tượng cùng interface để thêm hành vi. Adapter thì chuyển đổi giữa hai interface khác nhau."
      },
      {
        q: "Trong Node.js, vì sao export một instance từ module thường đủ để có hành vi singleton?",
        options: ["Vì Node chỉ chạy JavaScript trên một thread", "Vì module được cache nên mọi nơi import nhận cùng instance", "Vì TypeScript cấm gọi `new` hai lần với cùng class", "Vì V8 tự gộp các object có nội dung giống nhau"],
        answer: 1,
        explain: "Hệ thống module cache kết quả đánh giá module (theo đường dẫn đã resolve), nên mọi import cùng nhận một object. Ngoại lệ cần biết: nếu cùng một package bị cài thành hai bản ở hai chỗ trong node_modules, bạn sẽ có hai instance. Điều này không liên quan tới số thread."
      }
    ]
  },

  "p01.m3.t3": {
    videos: [
      { id: "HNnUUOUnUfo", title: "GIẢI THÍCH DI (Dependency Injection) qua ví dụ dễ hiểu !", channel: "Trung Phạm", lang: "vi", minutes: 7, embed: true },
      { id: "J1f5b4vcxCQ", title: "Dependency Injection, The Best Pattern", channel: "CodeAesthetic", lang: "en", minutes: 13, embed: true }
    ],
    sections: [
      {
        h: "Dependency Injection là gì",
        p: [
          "Dependency Injection (DI) nghĩa là một đối tượng nhận các phụ thuộc từ bên ngoài thay vì tự tạo ra chúng. `UserService` không gọi `new PostgresUserRepository()` bên trong, mà nhận repository qua constructor. DI là cách hiện thực hóa DIP trong code hằng ngày.",
          "Lợi ích rõ nhất là test được: trong unit test, bạn truyền vào repository in-memory hoặc mock và kiểm tra logic nghiệp vụ trong vài mili giây, không cần database. Lợi ích thứ hai là cấu hình tập trung: việc chọn cài đặt nào nằm ở một nơi duy nhất gọi là composition root."
        ]
      },
      {
        h: "DI thủ công trước, container sau",
        p: [
          "Bạn không cần framework để làm DI. Constructor injection cộng một file `main.ts` lắp ráp các đối tượng là đủ cho dự án nhỏ và giúp bạn hiểu rõ cơ chế."
        ],
        code: {
          lang: "typescript",
          file: "src/users/user.service.test.ts",
          src: `import { describe, it, expect } from "vitest";

interface UserRepository {
  findByEmail(email: string): Promise<{ id: string; email: string } | null>;
  create(email: string): Promise<{ id: string; email: string }>;
}

class UserService {
  constructor(private readonly repo: UserRepository) {}
  async register(email: string) {
    if (await this.repo.findByEmail(email)) throw new Error("EMAIL_TAKEN");
    return this.repo.create(email);
  }
}

class InMemoryUserRepo implements UserRepository {
  private rows: { id: string; email: string }[] = [];
  async findByEmail(email: string) { return this.rows.find((r) => r.email === email) ?? null; }
  async create(email: string) { const u = { id: String(this.rows.length + 1), email }; this.rows.push(u); return u; }
}

describe("UserService.register", () => {
  it("từ chối email trùng", async () => {
    const service = new UserService(new InMemoryUserRepo()); // tiêm bản giả
    await service.register("a@x.dev");
    await expect(service.register("a@x.dev")).rejects.toThrow("EMAIL_TAKEN");
  });
});`
        }
      },
      {
        h: "DI container trong NestJS",
        p: [
          "Khi ứng dụng có hàng chục service, lắp ráp thủ công trở nên dài dòng. DI container tự tạo đối tượng và phụ thuộc của nó theo đúng thứ tự. NestJS có container dựng sẵn: bạn đánh dấu class bằng `@Injectable()`, khai báo nó trong `providers` của module, và Nest đọc kiểu tham số constructor để tiêm vào. Thông tin kiểu này có được lúc chạy là nhờ tsconfig bật `experimentalDecorators` và `emitDecoratorMetadata` (template của Nest CLI đã bật sẵn); thiếu chúng, Nest không biết cần tiêm gì. Mặc định mỗi provider là singleton trong phạm vi ứng dụng.",
          "Interface của TypeScript biến mất lúc chạy nên Nest không dùng nó làm khóa được. Khi muốn tiêm theo abstraction, bạn dùng một token (string hoặc Symbol) với `@Inject(TOKEN)` và khai báo `useClass` hoặc `useValue` trong module. Trong test, `Test.createTestingModule` cho phép ghi đè provider bằng bản giả."
        ],
        code: {
          lang: "typescript",
          file: "src/users/users.module.ts",
          src: `import { Inject, Injectable, Module } from "@nestjs/common";

export const USER_REPO = Symbol("USER_REPO");
export interface UserRepository { findByEmail(email: string): Promise<unknown>; }

@Injectable()
export class PrismaUserRepository implements UserRepository {
  async findByEmail(email: string) { return null; /* truy vấn DB thật */ }
}

@Injectable()
export class UsersService {
  constructor(@Inject(USER_REPO) private readonly repo: UserRepository) {}
}

@Module({
  providers: [UsersService, { provide: USER_REPO, useClass: PrismaUserRepository }],
  exports: [UsersService],
})
export class UsersModule {}`
        }
      }
    ],
    summary: [
      "DI: đối tượng nhận phụ thuộc từ bên ngoài thay vì tự tạo.",
      "Lợi ích chính là test được bằng bản giả và cấu hình tập trung ở composition root.",
      "DI thủ công bằng constructor là đủ cho dự án nhỏ; container giúp khi có nhiều phụ thuộc.",
      "NestJS tiêm theo kiểu class; muốn tiêm theo interface cần token với `@Inject`."
    ],
    pitfalls: [
      "Gọi `new` phụ thuộc bên trong service, khiến không thể thay bằng bản giả khi test.",
      "Tiêm theo interface trong NestJS mà không có token, gặp lỗi Nest không resolve được dependency vì interface không tồn tại lúc chạy.",
      "Phụ thuộc vòng giữa hai service (A cần B, B cần A). Thường là dấu hiệu nên tách phần chung ra service thứ ba thay vì dùng `forwardRef`."
    ],
    quiz: [
      {
        q: "Lợi ích lớn nhất của DI khi viết unit test là gì?",
        options: ["Test được chạy song song trên nhiều thread", "Truyền được bản giả, test logic mà không cần database thật", "Không cần viết assertion vì container tự kiểm tra", "Container tự sinh test case cho từng provider"],
        answer: 1,
        explain: "Vì phụ thuộc đến từ bên ngoài, test tự quyết định truyền cài đặt nào. DI không liên quan tới đa luồng hay tự sinh test."
      },
      {
        q: "Vì sao trong NestJS bạn cần token như `@Inject(USER_REPO)` khi tiêm theo interface?",
        options: ["Vì tra cứu theo interface chậm hơn theo token", "Vì interface bị xóa khi biên dịch, không còn gì làm khóa", "Vì Nest cấm dùng interface trong chữ ký constructor", "Vì token giúp Nest mã hóa phụ thuộc khi tiêm"],
        answer: 1,
        explain: "Container cần một giá trị runtime làm khóa. Class tồn tại lúc chạy nên dùng được trực tiếp, còn interface thì không."
      },
      {
        q: "Composition root là gì?",
        options: ["Thư mục gốc chứa `package.json` của dự án", "Nơi duy nhất lắp ráp đối tượng và chọn cài đặt cụ thể", "Class cha mà mọi service phải kế thừa", "File khai báo chuỗi kết nối database"],
        answer: 1,
        explain: "Composition root là điểm lắp ráp đồ thị đối tượng, thường gần điểm khởi động như `main.ts` hoặc module gốc của Nest."
      }
    ]
  },

  "p01.m3.t4": {
    videos: [
      { id: "e-5obm1G_FY", title: "Learning Functional Programming with JavaScript - Anjana Vakil - JSUnconf", channel: "JSConf", lang: "en", minutes: 30, embed: true }
    ],
    sections: [
      {
        h: "Pure function và immutability",
        p: [
          "Pure function là hàm với cùng đầu vào luôn cho cùng đầu ra, và không có side effect: không sửa biến bên ngoài, không ghi database, không đọc giờ hệ thống hay số ngẫu nhiên. Hàm thuần dễ test nhất có thể: không cần mock, chỉ cần gọi và so sánh kết quả. Nó cũng an toàn khi cache kết quả hoặc chạy song song.",
          "Immutability là không sửa dữ liệu đã có mà tạo bản mới. Kết hợp hai ý này, bạn có được logic nghiệp vụ tách biệt khỏi I/O."
        ]
      },
      {
        h: "Higher-order function và composition",
        p: [
          "Higher-order function là hàm nhận hàm làm tham số hoặc trả về hàm. `map`, `filter`, `reduce` là ví dụ quen thuộc. Middleware của Express hay hàm `withRetry(fn)` cũng vậy.",
          "Function composition là ghép các hàm nhỏ thành pipeline: đầu ra của hàm này là đầu vào của hàm kế tiếp. Mỗi bước nhỏ, dễ đặt tên và test riêng."
        ],
        code: {
          lang: "typescript",
          file: "src/pricing.ts",
          src: `type Cart = { items: { price: number; qty: number }[]; coupon?: string };

// Các hàm thuần: không I/O, không mutate
const subtotal = (c: Cart) => c.items.reduce((s, i) => s + i.price * i.qty, 0);
const applyCoupon = (coupon?: string) => (amount: number) =>
  coupon === "SALE10" ? Math.round(amount * 0.9) : amount;
const addVat = (rate: number) => (amount: number) => Math.round(amount * (1 + rate));

const pipe = <T>(...fns: ((x: T) => T)[]) => (x: T) => fns.reduce((acc, f) => f(acc), x);

export function total(cart: Cart): number {
  return pipe<number>(applyCoupon(cart.coupon), addVat(0.1))(subtotal(cart));
}

console.log(total({ items: [{ price: 100_000, qty: 2 }], coupon: "SALE10" })); // 198000`
        }
      },
      {
        h: "Functional core, imperative shell",
        p: [
          "Code backend không thể thuần hoàn toàn: nó phải đọc database, gọi API, ghi log. Mẫu thực dụng là 'functional core, imperative shell'. Phần lõi chứa quy tắc nghiệp vụ dưới dạng hàm thuần: nhận dữ liệu, trả quyết định. Lớp vỏ bên ngoài lo I/O: đọc dữ liệu, gọi lõi, rồi thực thi kết quả.",
          "Ví dụ: hàm thuần `decideRefund(order, now)` trả về `{ approve: true, amount }` hoặc lý do từ chối. Service đọc order từ DB, truyền thời gian hiện tại vào như một tham số, gọi hàm và ghi kết quả. Toàn bộ quy tắc hoàn tiền phức tạp được test bằng hàng chục ca kiểm thử mà không cần mock gì. Mẹo quan trọng là truyền thời gian và dữ liệu ngẫu nhiên vào hàm như tham số, thay vì gọi `Date.now()` bên trong."
        ]
      }
    ],
    summary: [
      "Pure function: cùng đầu vào cho cùng đầu ra, không side effect; dễ test và an toàn khi cache.",
      "Higher-order function nhận hoặc trả về hàm; composition ghép hàm nhỏ thành pipeline.",
      "Functional core, imperative shell: quy tắc nghiệp vụ thuần ở lõi, I/O ở lớp vỏ.",
      "Truyền thời gian và giá trị ngẫu nhiên vào như tham số để giữ hàm thuần."
    ],
    pitfalls: [
      "Gọi `Date.now()` hoặc `Math.random()` trong logic nghiệp vụ khiến test không ổn định. Hãy truyền vào như tham số.",
      "Lạm dụng composition và point-free style đến mức code khó đọc với người mới. Tên hàm rõ ràng quan trọng hơn sự gọn gàng.",
      "Nghĩ rằng FP và OOP loại trừ nhau. Trong TypeScript, class service dùng hàm thuần bên trong là cách kết hợp phổ biến."
    ],
    quiz: [
      {
        q: "Hàm nào là pure function?",
        options: ["`(x) => { console.log(x); return x; }`", "`(a, b) => a + b`", "`() => Date.now()`", "`(u) => { u.age++; return u; }`"],
        answer: 1,
        explain: "`a + b` chỉ phụ thuộc đầu vào và không có side effect. Log là side effect, `Date.now()` cho kết quả khác nhau mỗi lần, còn mutate `u` sửa dữ liệu bên ngoài."
      },
      {
        q: "Trong mẫu 'functional core, imperative shell', lời gọi database nằm ở đâu?",
        options: ["Trong lõi thuần", "Ở lớp vỏ bên ngoài, bao quanh lõi", "Trong mọi hàm", "Trong hàm compose"],
        answer: 1,
        explain: "Lõi chỉ chứa quyết định thuần. Mọi I/O như database được đẩy ra lớp vỏ để lõi dễ test."
      },
      {
        q: "`const applyCoupon = (coupon) => (amount) => ...` là ví dụ của gì?",
        options: ["Đệ quy (recursion)", "Hàm trả về hàm (currying)", "Side effect ẩn", "Hàm thuần có memoization"],
        answer: 1,
        explain: "Hàm ngoài nhận `coupon` và trả về một hàm mới nhận `amount`. Kỹ thuật này giúp tạo các bước cấu hình sẵn để ghép vào pipeline."
      }
    ]
  },

  "p01.m3.t5": {
    videos: [
      { id: "-J3wNP6u5YU", title: "Naming Things in Code", channel: "CodeAesthetic", lang: "en", minutes: 7, embed: true }
    ],
    sections: [
      {
        h: "Code được đọc nhiều hơn được viết",
        p: [
          "Mỗi dòng code sẽ được đọc lại nhiều lần: khi review, khi debug, khi thêm tính năng. Clean code là code mà người khác, hoặc chính bạn sáu tháng sau, hiểu nhanh và sửa an toàn."
        ],
        list: [
          "Đặt tên theo ý nghĩa nghiệp vụ: `activeSubscribers` thay vì `list2`, `isExpired` cho boolean, động từ cho hàm như `calculateInvoice`.",
          "Hàm ngắn, làm một việc, ít tham số. Hơn 3 tham số thì gom thành một object có tên trường.",
          "Return sớm (guard clause) thay cho `if` lồng nhiều tầng.",
          "Tránh side effect ẩn: hàm tên `getUser` không được âm thầm ghi log audit hay cập nhật `lastSeen`.",
          "Comment giải thích 'vì sao', không lặp lại 'cái gì' mà code đã nói rõ.",
          "Thay magic number bằng hằng có tên: `MAX_LOGIN_ATTEMPTS = 5`."
        ]
      },
      {
        h: "Code smells hay gặp",
        p: [
          "Code smell là dấu hiệu bề mặt gợi ý vấn đề thiết kế sâu hơn. Nó không phải bug, nhưng làm code khó thay đổi. Các smell phổ biến: hàm dài hàng trăm dòng, class ôm quá nhiều việc (god class), code trùng lặp, danh sách tham số dài, dùng primitive cho khái niệm nghiệp vụ (tiền, email chỉ là `string` và `number` trần), `switch` theo kiểu lặp lại ở nhiều nơi, và shotgun surgery: một thay đổi nhỏ phải sửa ở mười file."
        ],
        code: {
          lang: "typescript",
          file: "src/refactor-example.ts",
          src: `type User = { active: boolean; emailVerified: boolean; plan: string };

// Trước: if lồng nhau, magic value
function canExport1(u: User | null) {
  if (u) {
    if (u.active) {
      if (u.emailVerified) {
        if (u.plan === "pro" || u.plan === "team") return true;
      }
    }
  }
  return false;
}

// Sau: guard clause, hằng có tên, tên rõ nghĩa
const PLANS_WITH_EXPORT = new Set(["pro", "team"]);

function canExport(user: User | null): boolean {
  if (!user?.active) return false;
  if (!user.emailVerified) return false;
  return PLANS_WITH_EXPORT.has(user.plan);
}`
        }
      },
      {
        h: "Refactor an toàn nhờ test",
        p: [
          "Refactoring là thay đổi cấu trúc code mà không đổi hành vi bên ngoài. Điều kiện tiên quyết là có test bao quanh phần sắp sửa. Với code cũ chưa có test, hãy viết characterization test trước: ghi lại hành vi hiện tại, kể cả hành vi trông lạ, rồi mới refactor.",
          "Quy trình an toàn: bước nhỏ, chạy test sau mỗi bước, commit thường xuyên. Tách refactor và thay đổi tính năng thành các commit hoặc PR riêng để review dễ dàng. Dùng công cụ refactor của IDE (rename, extract function, move file) thay vì sửa tay. Quy tắc hướng đạo sinh: rời khỏi đoạn code sạch hơn một chút so với lúc bạn đến."
        ]
      }
    ],
    summary: [
      "Đặt tên theo nghiệp vụ, hàm ngắn, guard clause, không side effect ẩn.",
      "Code smell là dấu hiệu thiết kế cần cải thiện: hàm dài, god class, trùng lặp, primitive obsession.",
      "Refactor là đổi cấu trúc, không đổi hành vi; cần test bao quanh trước khi bắt đầu.",
      "Làm từng bước nhỏ, chạy test liên tục, tách commit refactor khỏi commit tính năng."
    ],
    pitfalls: [
      "Refactor lớn cùng lúc với thêm tính năng trong một PR, khiến review không phân biệt được đâu là thay đổi hành vi.",
      "Refactor code chưa có test rồi vô tình đổi hành vi mà không ai biết. Viết characterization test trước.",
      "Viết comment mô tả lại từng dòng code thay vì đặt tên tốt hơn; comment sẽ lỗi thời khi code đổi."
    ],
    quiz: [
      {
        q: "Refactoring được định nghĩa là gì?",
        options: ["Viết lại toàn bộ module từ đầu theo thiết kế mới", "Đổi cấu trúc bên trong mà giữ nguyên hành vi bên ngoài", "Thêm tính năng mới kèm dọn dẹp code xung quanh", "Sửa bug và tối ưu hiệu năng cùng một lúc"],
        answer: 1,
        explain: "Refactoring giữ nguyên hành vi, chỉ cải thiện cấu trúc. Viết lại từ đầu hay thêm tính năng đều thay đổi phạm vi và rủi ro."
      },
      {
        q: "Trước khi refactor một module cũ không có test, bạn nên làm gì?",
        options: ["Xóa module và viết lại cho sạch", "Viết characterization test ghi lại hành vi hiện tại", "Refactor xong rồi nhờ QA kiểm tra thủ công", "Tắt linter để tránh cảnh báo khi sửa"],
        answer: 1,
        explain: "Characterization test là lưới an toàn, báo ngay khi hành vi thay đổi. Kiểm tra thủ công sau cùng dễ sót và chậm."
      },
      {
        q: "Hàm `getUser(id)` ngoài việc trả user còn cập nhật `lastSeenAt` trong database. Vấn đề là gì?",
        options: ["Hàm quá ngắn nên cần gộp thêm logic", "Side effect ẩn: tên không cho biết hàm ghi dữ liệu", "Hàm cần thêm tham số để nhận `lastSeenAt`", "Hàm nên dùng generic để trả về mọi entity"],
        answer: 1,
        explain: "Người gọi `getUser` mong đợi một thao tác đọc. Việc ghi ẩn gây bất ngờ, ví dụ khi gọi hàm này trong job báo cáo. Hãy tách thành hàm riêng có tên rõ."
      }
    ]
  }
});
