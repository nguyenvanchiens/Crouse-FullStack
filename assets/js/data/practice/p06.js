/* Bài tập chương p06 */
window.PRACTICE = window.PRACTICE || {};

// Quy ước của các bài "viết test": người học viết hàm nhận bản cài đặt cần kiểm tra và assert trên nó.
// __xanh: bộ test phải qua trên bản đúng. __do: bộ test phải đỏ trên bản bị cấy lỗi.
const P06_CHAM = `
const __chay = async (t, impl) => { try { await Promise.race([t(impl), sleep(900).then(() => { throw new Error('test chưa xong sau 0,9 giây'); })]); return null; } catch (e) { return e || new Error('lỗi'); } finally { if (clock.on) clock.uninstall(); } };
const __xanh = async (t, impl) => { const e = await __chay(t, impl); if (e) assert.fail('Test của bạn báo đỏ trên bản đúng: ' + (e.message || e)); };
const __do = async (t, impl) => { if (!(await __chay(t, impl))) assert.fail('Toàn bộ test của bạn vẫn xanh trên bản hỏng này'); };
`;
const P06_XANH = 'Bản này làm đúng đặc tả, nên test đỏ nghĩa là kỳ vọng trong test sai. Đọc thông báo, đối chiếu con số bạn chờ với đề bài.';

/* ===================== Phần 1: Chiến lược kiểm thử ===================== */
Object.assign(window.PRACTICE, {
  'p06.m0.t0': {
    do: 'Chọn tầng test rẻ nhất mà vẫn bắt được từng loại lỗi của một API',
    ex: [{
      type: 'classify', t: 'Chín lỗi lọt lên production tháng trước',
      task: ['Đội Task API ngồi lại xem chín lỗi đã lọt lên production. Với mỗi lỗi, chọn tầng kiểm tra rẻ nhất (nhanh nhất, dễ viết nhất) mà vẫn chắc chắn bắt được nó.', 'Tầng nào cũng bắt được thì chọn tầng đứng trước trong danh sách.'],
      buckets: ['Type check và lint', 'Unit test', 'Integration test với PostgreSQL thật', 'API e2e qua HTTP', 'Load test'],
      items: [
        { t: 'Gọi `repo.create(data)` mà quên `await`, lỗi ghi bị nuốt', a: 0, why: 'Luật `no-floating-promises` thấy ngay khi bạn lưu file, không cần chạy code. Viết test để bắt lỗi này tốn công hơn nhiều.' },
        { t: 'Task có hạn đúng 10:00 bị tính quá hạn ngay lúc 10:00', a: 1, why: 'Đây là một phép so sánh trong hàm thuần. Gọi hàm với đúng giá trị biên là thấy, không cần database hay HTTP.' },
        { t: 'Thêm một người vào project hai lần, danh sách có hai dòng trùng', a: 2, why: 'Thứ chặn trùng là khoá chính hoặc ràng buộc unique trong PostgreSQL. Repository giả bằng `Map` không có ràng buộc đó để mà vi phạm.' },
        { t: 'Endpoint xoá project quên gắn guard, ai cũng gọi được', a: 3, why: 'Gọi thẳng service thì guard không chạy nên test vẫn xanh. Phải gửi request HTTP không token và chờ 401.' },
        { t: 'Trang danh sách chạy tốt với một người, đứng hình khi 200 người mở cùng lúc', a: 4, why: 'Từng request đều đúng và nhanh. Lỗi chỉ hiện khi nhiều request tranh nhau connection pool.' },
        { t: 'Câu SQL lọc task theo hạn dùng sai tên cột `due_date`', a: 2, why: 'Chuỗi SQL chỉ được kiểm tra khi PostgreSQL thật phân tích nó. TypeScript thấy một chuỗi hợp lệ, mock thì trả dữ liệu dựng sẵn.' },
        { t: 'Hàm nhận `assigneeId: string` nhưng bị truyền `null`', a: 0, why: 'Bật `strict` thì `tsc` từ chối ngay. Không cần viết test cho thứ trình biên dịch đã chứng minh.' },
        { t: 'Giảm 10% của 99.999 đồng ra số tiền lẻ phần thập phân', a: 1, why: 'Tính tiền là logic thuần: vào số, ra số. Unit test chạy vài mili giây và thử được hàng chục giá trị.' },
        { t: 'Lỗi 400 trả về dạng JSON mặc định của Nest thay vì Problem Details', a: 3, why: 'Hình dạng body lỗi do filter toàn cục quyết định, chỉ thấy khi request đi qua cả ứng dụng đã cấu hình như `main.ts`.' }
      ],
      hints: ['Hỏi: thành phần nào thật sự làm ra lỗi? Trình biên dịch, một hàm, PostgreSQL, hay cả đường đi của request?'],
      after: 'Tầng rẻ nhất cho kết quả sớm nhất và chỉ đúng chỗ hỏng nhất. Chỉ leo lên tầng trên khi tầng dưới không nhìn thấy lỗi.'
    }]
  },

  'p06.m0.t1': {
    do: 'Viết unit test cho hàm nghiệp vụ thuần, đủ giá trị biên để bản sai phải đỏ',
    ex: [{
      type: 'code', lang: 'ts', t: 'Test cho luật "task quá hạn"',
      task: [
        'Hàm `isOverdue(task, now)` quyết định task nào hiện màu đỏ. Luật: task quá hạn khi có `dueAt`, chưa `done`, và `dueAt` nằm trước `now`. Đúng thời điểm `dueAt` thì chưa quá hạn. `dueAt` là chuỗi ISO 8601, có thể mang múi giờ bất kỳ như `Z` hay `+07:00`.',
        'Bạn không viết hàm đó. Bạn viết `testIsOverdue(isOverdue)`: gọi hàm được truyền vào với nhiều đầu vào và `assert` kết quả. Bài chấm sẽ đưa cho nó bản đúng (phải chạy hết không lỗi) rồi từng bản hỏng (phải có ít nhất một `assert` ném lỗi).',
        'Có sẵn, không cần import: `assert.equal(thựcTế, mongĐợi)` tương đương `expect(thựcTế).toBe(mongĐợi)` của Vitest, `assert.deepEqual` tương đương `toEqual`, `await assert.rejects(promise)` tương đương `rejects.toThrow()`.'
      ],
      starter: `interface TaskLike { status: 'todo' | 'doing' | 'done'; dueAt: string | null }
type IsOverdue = (task: TaskLike, now: Date) => boolean;

export function testIsOverdue(isOverdue: IsOverdue): void {
  // Arrange: cố định "bây giờ" để test cho cùng kết quả mọi lúc
  const now = new Date('2026-03-01T03:00:00Z');

  // Act + Assert
  assert.equal(isOverdue({ status: 'todo', dueAt: '2026-02-28T03:00:00Z' }, now), true);

  // Viết tiếp các trường hợp còn lại
}
`,
      solution: `interface TaskLike { status: 'todo' | 'doing' | 'done'; dueAt: string | null }
type IsOverdue = (task: TaskLike, now: Date) => boolean;

export function testIsOverdue(isOverdue: IsOverdue): void {
  const now = new Date('2026-03-01T03:00:00Z');
  const cases: [string, TaskLike, boolean][] = [
    ['todo, hạn hôm qua', { status: 'todo', dueAt: '2026-02-28T03:00:00Z' }, true],
    ['doing, hạn hôm qua', { status: 'doing', dueAt: '2026-02-28T03:00:00Z' }, true],
    ['done thì không bao giờ quá hạn', { status: 'done', dueAt: '2026-02-28T03:00:00Z' }, false],
    ['không có hạn', { status: 'todo', dueAt: null }, false],
    ['còn một ngày', { status: 'todo', dueAt: '2026-03-02T03:00:00Z' }, false],
    ['đúng thời điểm hết hạn', { status: 'todo', dueAt: '2026-03-01T03:00:00Z' }, false],
    ['vừa qua 1 ms', { status: 'todo', dueAt: '2026-03-01T02:59:59.999Z' }, true],
    ['hạn 9h giờ Việt Nam, bây giờ là 10h', { status: 'todo', dueAt: '2026-03-01T09:00:00+07:00' }, true]
  ];
  for (const [name, task, expected] of cases) assert.equal(isOverdue(task, now), expected, name);
}
`,
      setup: P06_CHAM + `
const __od = (t, now) => t.status !== 'done' && t.dueAt !== null && new Date(t.dueAt).getTime() < now.getTime();
`,
      tests: [
        { n: 'Bản đúng: test phải xanh', run: `await __xanh(testIsOverdue, __od);`, why: P06_XANH },
        { n: 'Bắt được: task đã xong vẫn báo quá hạn', run: `await __do(testIsOverdue, (t, now) => t.dueAt !== null && new Date(t.dueAt).getTime() < now.getTime());`, why: 'Người dùng thấy cả trăm task đã xong hiện màu đỏ. Chưa có ca nào có `status` là `done` mà hạn đã qua.' },
        { n: 'Bắt được: task không có hạn bị báo quá hạn', run: `await __do(testIsOverdue, (t, now) => t.status !== 'done' && new Date(t.dueAt).getTime() < now.getTime());`, why: '`new Date(null)` là năm 1970 nên luôn "đã qua". Thiếu ca `dueAt` là `null`.' },
        { n: 'Bắt được: báo quá hạn đúng vào thời điểm hết hạn', run: `await __do(testIsOverdue, (t, now) => t.status !== 'done' && t.dueAt !== null && new Date(t.dueAt).getTime() <= now.getTime());`, why: 'Lệch `<` với `<=` chỉ lộ ra khi hai thời điểm bằng nhau tuyệt đối. Hãy thử đúng giá trị nằm trên ranh giới.' },
        { n: 'Bắt được: so sánh hai chuỗi thay vì hai thời điểm', run: `await __do(testIsOverdue, (t, now) => t.status !== 'done' && t.dueAt !== null && t.dueAt < now.toISOString());`, why: 'Bản này đúng khi mọi hạn đều viết theo UTC. Khách ở Việt Nam gửi hạn kèm `+07:00` thì sai. Đề có nói `dueAt` mang múi giờ bất kỳ.' },
        { n: 'Bắt được: chỉ tính task đang làm, bỏ sót todo', run: `await __do(testIsOverdue, (t, now) => t.status === 'doing' && t.dueAt !== null && new Date(t.dueAt).getTime() < now.getTime());`, why: 'Cần ít nhất một ca `todo` đã qua hạn và chờ `true`.' },
        { n: 'Bắt được: task quá hạn dưới một giờ bị bỏ qua', run: `await __do(testIsOverdue, (t, now) => t.status !== 'done' && t.dueAt !== null && now.getTime() - new Date(t.dueAt).getTime() >= 3600000);`, why: 'Các ca của bạn chỉ dùng hạn cách xa cả ngày. Thử một hạn vừa mới qua, sát ranh giới.' }
      ],
      hints: ['Với mỗi luật trong đề, viết một ca nằm ngay trên ranh giới và một ca ngay cạnh nó.'],
      wrong: [
        { code: `interface T { status: 'todo' | 'doing' | 'done'; dueAt: string | null }
export function testIsOverdue(isOverdue: (t: T, now: Date) => boolean): void {
  const now = new Date('2026-03-01T03:00:00Z');
  assert.equal(isOverdue({ status: 'todo', dueAt: '2026-02-01T03:00:00Z' }, now), true);
  assert.equal(isOverdue({ status: 'done', dueAt: '2026-02-01T03:00:00Z' }, now), false);
  assert.equal(isOverdue({ status: 'todo', dueAt: null }, now), false);
  assert.equal(isOverdue({ status: 'todo', dueAt: '2026-04-01T03:00:00Z' }, now), false);
}`, fails: 'đúng vào thời điểm hết hạn' },
        { code: `interface T { status: 'todo' | 'doing' | 'done'; dueAt: string | null }
export function testIsOverdue(isOverdue: (t: T, now: Date) => boolean): void {
  const now = new Date('2026-03-01T03:00:00Z');
  assert.equal(isOverdue({ status: 'todo', dueAt: '2026-03-01T03:00:00Z' }, now), true);
}`, fails: 'Bản đúng' }
      ],
      after: 'Cách bài này chấm bạn cũng là cách tự kiểm tra bộ test ở dự án thật: cố tình làm hỏng code, xem có test nào đỏ không.'
    }, {
      type: 'code', lang: 'ts', t: 'Test cả bảng phân quyền trong project',
      task: [
        'Thành viên project có vai trò `owner`, `editor` hoặc `viewer`. Hàm `can(role, action)` trả `true` hoặc `false` theo bảng: `owner` làm được cả bốn việc `read`, `edit`, `delete`, `invite`; `editor` làm được `read` và `edit`; `viewer` chỉ được `read`.',
        'Viết `testCan(can)` kiểm tra đủ 12 ô của bảng. Khi một ô sai, thông báo lỗi phải cho biết là vai trò nào, việc nào: truyền thông báo làm tham số thứ ba của `assert.equal`, có chứa tên vai trò và tên việc.'
      ],
      starter: `type Role = 'owner' | 'editor' | 'viewer';
type Action = 'read' | 'edit' | 'delete' | 'invite';

export function testCan(can: (role: Role, action: Action) => boolean): void {
  // Viết ở đây
}
`,
      solution: `type Role = 'owner' | 'editor' | 'viewer';
type Action = 'read' | 'edit' | 'delete' | 'invite';

export function testCan(can: (role: Role, action: Action) => boolean): void {
  const allowed: Record<Role, Record<Action, boolean>> = {
    owner: { read: true, edit: true, delete: true, invite: true },
    editor: { read: true, edit: true, delete: false, invite: false },
    viewer: { read: true, edit: false, delete: false, invite: false }
  };
  const actions: Action[] = ['read', 'edit', 'delete', 'invite'];
  for (const role of ['owner', 'editor', 'viewer'] as const) {
    for (const action of actions) assert.equal(can(role, action), allowed[role][action], role + ' ' + action);
  }
}
`,
      setup: P06_CHAM + `
const __bang = { owner: ['read', 'edit', 'delete', 'invite'], editor: ['read', 'edit'], viewer: ['read'] };
const __can = (r, a) => __bang[r].includes(a);
const __lat = (r, a) => (x, y) => (x === r && y === a ? !__can(x, y) : __can(x, y));
`,
      tests: [
        { n: 'Bản đúng: test phải xanh', run: `await __xanh(testCan, __can);`, why: P06_XANH },
        { n: 'Bắt được: editor xoá được project', run: `await __do(testCan, __lat('editor', 'delete'));`, why: 'Cho thừa quyền là lỗi nguy hiểm nhất và ít ai báo. Ô `editor` + `delete` phải chờ `false`.' },
        { n: 'Bắt được: viewer sửa được task', run: `await __do(testCan, __lat('viewer', 'edit'));`, why: 'Người chỉ được xem lại sửa được dữ liệu. Kiểm tra cả những ô bị cấm, không chỉ ô được phép.' },
        { n: 'Bắt được: owner không mời được ai', run: `await __do(testCan, __lat('owner', 'invite'));`, why: 'Chỉ kiểm tra các ô bị cấm thì một hàm luôn trả `false` cũng qua.' },
        { n: 'Bắt được: sai ở bất kỳ ô nào trong 12 ô', run: `for (const r of ['owner', 'editor', 'viewer']) for (const a of ['read', 'edit', 'delete', 'invite']) if (!(await __chay(testCan, __lat(r, a)))) assert.fail('Lật ô ' + r + ' + ' + a + ' mà test vẫn xanh');`, why: 'Bảng nhỏ thì kiểm tra hết. Bỏ sót ô nào là chỗ đó sẽ hỏng mà không ai biết.' },
        { n: 'Thông báo khi đỏ có nêu vai trò và việc', run: `const e = await __chay(testCan, __lat('viewer', 'invite')); assert(e, 'Test không đỏ'); assert.match(e.message, /viewer/); assert.match(e.message, /invite/);`, why: 'CI chỉ in "cần false, nhận được true" thì người sửa phải mở máy lên dò. Trong Vitest, `it.each` với tên test có tham số làm việc này.' }
      ],
      hints: ['Viết bảng kết quả mong đợi thành dữ liệu, rồi một vòng lặp gọi hàm cho từng ô.'],
      wrong: [
        { code: `type Role = 'owner' | 'editor' | 'viewer';
type Action = 'read' | 'edit' | 'delete' | 'invite';
export function testCan(can: (role: Role, action: Action) => boolean): void {
  assert.equal(can('owner', 'delete'), true, 'owner delete');
  assert.equal(can('editor', 'edit'), true, 'editor edit');
  assert.equal(can('viewer', 'edit'), false, 'viewer edit');
  assert.equal(can('viewer', 'invite'), false, 'viewer invite');
}`, fails: 'editor xoá được project' },
        { code: `type Role = 'owner' | 'editor' | 'viewer';
type Action = 'read' | 'edit' | 'delete' | 'invite';
export function testCan(can: (role: Role, action: Action) => boolean): void {
  const b: Record<Role, Action[]> = { owner: ['read', 'edit', 'delete', 'invite'], editor: ['read', 'edit'], viewer: ['read'] };
  for (const r of ['owner', 'editor', 'viewer'] as const) for (const a of ['read', 'edit', 'delete', 'invite'] as const) assert.equal(can(r, a), b[r].includes(a));
}`, fails: 'Thông báo khi đỏ' }
      ]
    }]
  },

  'p06.m0.t2': {
    do: 'Dùng fake, spy và đồng hồ giả để test service và lời gọi HTTP có thời gian chờ',
    ex: [{
      type: 'code', lang: 'ts', t: 'Test TasksService với repository trong bộ nhớ',
      task: [
        '`TasksService` của Task API có hai luật: mỗi project tối đa 5 task `doing` (vượt thì lỗi có `code` là `wip-limit-exceeded`), và sửa task kèm `expectedVersion` đã cũ thì lỗi có `code` là `version-conflict`, dữ liệu giữ nguyên. Không truyền `expectedVersion` thì bỏ qua kiểm tra phiên bản. Task mới có `status: "todo"`, `version: 1`; mỗi lần sửa thành công `version` tăng 1.',
        'Viết `testTasksService(newService)`. Mỗi lần gọi `newService()` bạn có một service mới chạy trên `InMemoryTaskRepository` rỗng: đó là fake, nên cứ tạo và sửa task thật, không cần mock gì.',
        '`await assert.rejects(promise)` trả về lỗi đã bắt được, nhờ đó kiểm tra được `code` của lỗi.'
      ],
      starter: `type Status = 'todo' | 'doing' | 'done';
interface Task { id: string; projectId: string; title: string; status: Status; version: number }
interface TasksService {
  create(input: { projectId: string; title: string }): Promise<Task>;
  get(id: string): Promise<Task>;
  update(id: string, changes: { title?: string; status?: Status }, expectedVersion?: number): Promise<Task>;
}

export async function testTasksService(newService: () => TasksService): Promise<void> {
  const service = newService();
  const t = await service.create({ projectId: 'p1', title: 'Viết test' });
  assert.equal(t.status, 'todo');
  // Viết tiếp cho hai luật nghiệp vụ
}
`,
      solution: `type Status = 'todo' | 'doing' | 'done';
interface Task { id: string; projectId: string; title: string; status: Status; version: number }
interface TasksService {
  create(input: { projectId: string; title: string }): Promise<Task>;
  get(id: string): Promise<Task>;
  update(id: string, changes: { title?: string; status?: Status }, expectedVersion?: number): Promise<Task>;
}

export async function testTasksService(newService: () => TasksService): Promise<void> {
  // Luật 5 task doing
  let service = newService();
  const doing: Task[] = [];
  for (let i = 1; i <= 5; i++) {
    const t = await service.create({ projectId: 'p1', title: 'task ' + i });
    doing.push(await service.update(t.id, { status: 'doing' }));
  }
  const sixth = await service.create({ projectId: 'p1', title: 'task 6' });
  const wip = await assert.rejects(service.update(sixth.id, { status: 'doing' }));
  assert.equal(wip.code, 'wip-limit-exceeded');
  assert.equal((await service.get(sixth.id)).status, 'todo');

  const renamed = await service.update(doing[0].id, { title: 'đổi tên', status: 'doing' });
  assert.equal(renamed.title, 'đổi tên', 'task đang doing vẫn sửa được khi project đã đủ 5');
  const other = await service.create({ projectId: 'p2', title: 'project khác' });
  assert.equal((await service.update(other.id, { status: 'doing' })).status, 'doing', 'giới hạn tính riêng từng project');
  await service.update(doing[1].id, { status: 'done' });
  assert.equal((await service.update(sixth.id, { status: 'doing' })).status, 'doing', 'xong một task thì có chỗ');

  // Luật phiên bản
  service = newService();
  const t = await service.create({ projectId: 'p1', title: 'A' });
  assert.equal((await service.update(t.id, { title: 'B' }, 1)).version, 2);
  const conflict = await assert.rejects(service.update(t.id, { title: 'C' }, 1));
  assert.equal(conflict.code, 'version-conflict');
  assert.equal((await service.get(t.id)).title, 'B', 'bị từ chối thì dữ liệu giữ nguyên');
  assert.equal((await service.update(t.id, { title: 'D' })).title, 'D');
}
`,
      setup: P06_CHAM + `
const __svc = (o = {}) => () => {
  const rows = new Map(); let n = 0;
  const err = (code) => Object.assign(new Error(o.loiChung ? 'Internal error' : code), o.loiChung ? {} : { code });
  const get = async (id) => { const t = rows.get(id); if (!t) throw err('task-not-found'); return { ...t }; };
  return {
    get,
    async create(d) { const t = { id: 'id-' + ++n, status: 'todo', version: 1, ...d }; rows.set(t.id, t); return { ...t }; },
    async update(id, ch, ver) {
      const t = await get(id), next = { ...t, ...ch, version: t.version + (o.khongTang ? 0 : 1) };
      if (!o.boVersion && ver !== undefined && ver !== t.version) { if (o.ghiTruoc) rows.set(id, next); throw err('version-conflict'); }
      if (ch.status === 'doing' && (o.chanCaDangLam || t.status !== 'doing')) {
        const c = [...rows.values()].filter((x) => (o.moiProject || x.projectId === t.projectId) && (o.demCaDone ? x.status !== 'todo' : x.status === 'doing')).length;
        if (c >= (o.max ?? 5)) throw err('wip-limit-exceeded');
      }
      rows.set(id, next); return { ...next };
    }
  };
};
`,
      tests: [
        { n: 'Bản đúng: test phải xanh', run: `await __xanh(testTasksService, __svc());`, why: P06_XANH },
        { n: 'Bắt được: cho phép tới 6 task doing', run: `await __do(testTasksService, __svc({ max: 6 }));`, why: 'Giới hạn lệch một đơn vị. Phải tạo đủ 5 task `doing` rồi thử task thứ sáu.' },
        { n: 'Bắt được: chỉ cho 4 task doing', run: `await __do(testTasksService, __svc({ max: 4 }));`, why: 'Task thứ năm phải được nhận. Không kiểm tra phía được phép thì siết quá tay cũng không ai biết.' },
        { n: 'Bắt được: đếm lẫn task của project khác', run: `await __do(testTasksService, __svc({ moiProject: true }));`, why: 'Một đội bận làm cả công ty bị chặn. Cần một ca có hai `projectId`.' },
        { n: 'Bắt được: task done vẫn chiếm chỗ', run: `await __do(testTasksService, __svc({ demCaDone: true }));`, why: 'Sau một tuần project nào cũng kẹt. Cần ca chuyển một task sang `done` rồi thử lại.' },
        { n: 'Bắt được: project đủ 5 task doing thì không sửa nổi chính các task đó', run: `await __do(testTasksService, __svc({ chanCaDangLam: true }));`, why: 'Người dùng đổi tiêu đề một task đang làm, form gửi kèm `status: "doing"`, và nhận lỗi 409 vô lý.' },
        { n: 'Bắt được: không kiểm tra phiên bản', run: `await __do(testTasksService, __svc({ boVersion: true }));`, why: 'Hai người cùng sửa, người lưu sau đè mất bản của người trước mà không ai được báo.' },
        { n: 'Bắt được: báo xung đột nhưng đã ghi đè', run: `await __do(testTasksService, __svc({ ghiTruoc: true }));`, why: 'Client nhận 409 nên tưởng dữ liệu còn nguyên. Sau khi bị từ chối phải đọc lại task để xem nó có đổi không.' },
        { n: 'Bắt được: version không tăng sau khi sửa', run: `await __do(testTasksService, __svc({ khongTang: true }));`, why: 'Version đứng yên thì phép so phiên bản không bao giờ phát hiện xung đột.' },
        { n: 'Bắt được: ném lỗi chung thay vì lỗi nghiệp vụ', run: `await __do(testTasksService, __svc({ loiChung: true }));`, why: 'Chỉ kiểm tra "có lỗi" thì `TypeError` do gõ nhầm cũng làm test xanh. Kiểm tra `code`, vì filter dựa vào nó để trả 409 thay cho 500.' }
      ],
      hints: ['Sau mỗi lần bị từ chối, đọc lại dữ liệu. Với mỗi điều cấm, viết thêm một ca hợp lệ sát cạnh nó.'],
      wrong: [
        { code: `type Status = 'todo' | 'doing' | 'done';
interface Task { id: string; projectId: string; title: string; status: Status; version: number }
interface S { create(i: { projectId: string; title: string }): Promise<Task>; get(id: string): Promise<Task>; update(id: string, c: { title?: string; status?: Status }, v?: number): Promise<Task> }
export async function testTasksService(newService: () => S): Promise<void> {
  const s = newService();
  const ids: string[] = [];
  for (let i = 0; i < 6; i++) ids.push((await s.create({ projectId: 'p1', title: 't' + i })).id);
  for (const id of ids.slice(0, 5)) await s.update(id, { status: 'doing' });
  await assert.rejects(s.update(ids[5], { status: 'doing' }));
  await s.update(ids[0], { title: 'B' }, 2);
  await assert.rejects(s.update(ids[0], { title: 'C' }, 2));
}`, fails: 'ném lỗi chung' },
        { code: `type Status = 'todo' | 'doing' | 'done';
interface Task { id: string; projectId: string; title: string; status: Status; version: number }
interface S { create(i: { projectId: string; title: string }): Promise<Task>; get(id: string): Promise<Task>; update(id: string, c: { title?: string; status?: Status }, v?: number): Promise<Task> }
export async function testTasksService(newService: () => S): Promise<void> {
  const s = newService();
  const t = await s.create({ projectId: 'p1', title: 'A' });
  await s.update(t.id, { title: 'B' }, 1);
  assert.rejects(s.update(t.id, { title: 'C' }, 1)); // quên await
}`, fails: 'không kiểm tra phiên bản' }
      ],
      after: 'Nếu mock `countByStatus` trả sẵn số 5, bản "đếm lẫn project khác" vẫn xanh vì mock không quan tâm bạn hỏi project nào. Fake thì có.'
    }, {
      type: 'code', lang: 'ts', t: 'Test client gọi API tỷ giá: timeout và thử lại',
      task: [
        '`getRate(fetchFn, "USD")` gọi `fetchFn("https://rates.example.com/v1/USD", { signal })` và trả về trường `rate` trong JSON. Luật: status từ 500 trở lên, hoặc quá 2000 ms chưa có phản hồi, thì chờ 500 ms rồi gọi lại, tổng cộng tối đa 3 lần gọi; hết lượt thì reject. Status 4xx thì reject ngay, không gọi lại.',
        'Viết `testGetRate(getRate)`. Bạn tự làm `fetchFn` giả bằng `spy(async (url, init) => ...)`; spy có `.count` (số lần được gọi) và `.calls` (tham số từng lần).',
        'Không chờ thật. Gọi `clock.install()` trước, sau đó `await clock.tick(ms)` để đẩy đồng hồ đi. Vì hàm chưa xong khi bạn gọi, hãy giữ Promise lại: `const p = getRate(...)`, đẩy đồng hồ, rồi mới `await p`.'
      ],
      starter: `interface Res { status: number; json(): Promise<{ rate: number }> }
type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Res>;
type GetRate = (fetchFn: FetchFn, currency: string) => Promise<number>;

const reply = (status: number, rate = 0): Res => ({ status, json: async () => ({ rate }) });

export async function testGetRate(getRate: GetRate): Promise<void> {
  clock.install();
  const ok = spy<Parameters<FetchFn>, Promise<Res>>(async () => reply(200, 25400));
  assert.equal(await getRate(ok, 'USD'), 25400);
  // Viết tiếp: 500 rồi 200, 4xx, luôn 500, không bao giờ trả lời
}
`,
      solution: `interface Res { status: number; json(): Promise<{ rate: number }> }
type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Res>;
type GetRate = (fetchFn: FetchFn, currency: string) => Promise<number>;

const reply = (status: number, rate = 0): Res => ({ status, json: async () => ({ rate }) });
const fake = (impl: (n: number) => Promise<Res>) => {
  let n = 0;
  return spy<Parameters<FetchFn>, Promise<Res>>(() => impl(++n));
};

export async function testGetRate(getRate: GetRate): Promise<void> {
  clock.install();

  const ok = fake(async () => reply(200, 25400));
  assert.equal(await getRate(ok, 'USD'), 25400);
  assert.equal(ok.count, 1);
  assert.equal(ok.calls[0][0], 'https://rates.example.com/v1/USD');

  // 500 một lần rồi khỏi, phải chờ đủ 500 ms mới gọi lại
  const flaky = fake(async (n) => (n === 1 ? reply(500) : reply(200, 25400)));
  const p1 = getRate(flaky, 'USD');
  await clock.tick(499);
  assert.equal(flaky.count, 1, 'chưa đủ 500 ms thì chưa gọi lại');
  await clock.tick(1);
  assert.equal(flaky.count, 2);
  assert.equal(await p1, 25400);

  // 4xx: gọi lại cũng vô ích
  const notFound = fake(async () => reply(404));
  const p2 = assert.rejects(getRate(notFound, 'XXX'));
  await clock.tick(60_000);
  await p2;
  assert.equal(notFound.count, 1);

  // Hỏng mãi: đúng 3 lần rồi báo lỗi
  const down = fake(async () => reply(503));
  const p3 = assert.rejects(getRate(down, 'USD'));
  await clock.tick(60_000);
  await p3;
  assert.equal(down.count, 3);

  // Lần đầu treo, sau 2000 + 500 ms gọi lại
  const hang = fake((n) => (n === 1 ? new Promise<Res>(() => {}) : Promise.resolve(reply(200, 25400))));
  const p4 = getRate(hang, 'USD');
  await clock.tick(2499);
  assert.equal(hang.count, 1);
  await clock.tick(1);
  assert.equal(hang.count, 2);
  assert.equal(await p4, 25400);
}
`,
      setup: P06_CHAM + `
const __rate = (o = {}) => async (goi, cur) => {
  const tries = o.tries ?? 3;
  for (let n = 1; ; n++) {
    let t; const ac = new AbortController();
    try {
      const het = new Promise((_, r) => { if (!o.khongTimeout) t = setTimeout(() => { ac.abort(); r(new Error('timeout')); }, o.timeout ?? 2000); });
      const res = await Promise.race([goi('https://rates.example.com/v1/' + (o.saiMa ? 'usd' : cur), { signal: ac.signal }), het]);
      if (res.status >= (o.goiLai4xx ? 400 : 500)) throw new Error('HTTP ' + res.status);
      if (res.status >= 400) throw Object.assign(new Error('HTTP ' + res.status), { ngay: true });
      return (await res.json()).rate;
    } catch (e) {
      if (e.ngay || n >= tries || o.khongGoiLai) { if (o.nuotLoi) return 0; throw e; }
      if (!o.khongCho) await new Promise((r) => setTimeout(r, 500));
    } finally { clearTimeout(t); }
  }
};
`,
      tests: [
        { n: 'Bản đúng: test phải xanh', run: `await __xanh(testGetRate, __rate());`, why: P06_XANH + ' Nếu thông báo là "test chưa xong", bạn đang `await` trước khi đẩy đồng hồ.' },
        { n: 'Bắt được: không thử lại khi nhận 500', run: `await __do(testGetRate, __rate({ khongGoiLai: true }));`, why: 'Cổng tỷ giá chập chờn một giây là trang lỗi ngay. Cần một `fetchFn` giả lần đầu trả 500, lần sau trả 200.' },
        { n: 'Bắt được: thử lại cả lỗi 4xx', run: `await __do(testGetRate, __rate({ goiLai4xx: true }));`, why: 'Mã tiền tệ sai thì gọi lại bao nhiêu lần vẫn sai. Đếm số lần gọi sau khi trả 404.' },
        { n: 'Bắt được: gọi lại quá 3 lần', run: `await __do(testGetRate, __rate({ tries: 5 }));`, why: 'Bên kia đang yếu mà bị dội thêm gấp rưỡi. Để `fetchFn` luôn hỏng rồi so đúng số lần gọi.' },
        { n: 'Bắt được: gọi lại dồn dập, không chờ 500 ms', run: `await __do(testGetRate, __rate({ khongCho: true }));`, why: 'Kết quả cuối giống hệt nhau nên chỉ thấy được khi nhìn vào thời điểm: đẩy đồng hồ tới 499 ms, lúc đó phải mới có một lần gọi.' },
        { n: 'Bắt được: không có timeout', run: `await __do(testGetRate, __rate({ khongTimeout: true }));`, why: 'Bên kia nhận kết nối rồi im lặng thì request của bạn treo vô hạn. Cần `fetchFn` trả về Promise không bao giờ xong.' },
        { n: 'Bắt được: timeout 20 giây thay vì 2 giây', run: `await __do(testGetRate, __rate({ timeout: 20000 }));`, why: 'Thừa một số 0. Nếu test đẩy đồng hồ một phát 60 giây thì không phân biệt được; hãy dừng đúng thời điểm lần gọi thứ hai phải xảy ra.' },
        { n: 'Bắt được: hết lượt thì trả về 0 thay vì báo lỗi', run: `await __do(testGetRate, __rate({ nuotLoi: true }));`, why: 'Tỷ giá 0 đi tiếp vào phép nhân và đơn hàng thành miễn phí. Khi hỏng mãi, Promise phải reject.' },
        { n: 'Bắt được: gọi sai địa chỉ', run: `await __do(testGetRate, __rate({ saiMa: true }));`, why: '`fetchFn` giả trả lời mọi địa chỉ như nhau, nên phải tự kiểm tra URL trong `calls[0][0]`.' }
      ],
      hints: ['Để biết code có chờ đúng hay không, dừng đồng hồ ngay trước thời điểm đó, đếm số lần gọi, rồi đẩy thêm 1 ms và đếm lại.'],
      wrong: [
        { code: `interface Res { status: number; json(): Promise<{ rate: number }> }
type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Res>;
const reply = (status: number, rate = 0): Res => ({ status, json: async () => ({ rate }) });
export async function testGetRate(getRate: (f: FetchFn, c: string) => Promise<number>): Promise<void> {
  clock.install();
  let n = 0;
  const f = spy<Parameters<FetchFn>, Promise<Res>>(async () => (++n === 1 ? reply(500) : reply(200, 5)));
  const p = getRate(f, 'USD');
  await clock.tick(60_000);
  assert.equal(await p, 5);
  assert.equal(f.count, 2);
}`, fails: 'gọi lại dồn dập' },
        { code: `interface Res { status: number; json(): Promise<{ rate: number }> }
type FetchFn = (url: string, init: { signal: AbortSignal }) => Promise<Res>;
const reply = (status: number, rate = 0): Res => ({ status, json: async () => ({ rate }) });
export async function testGetRate(getRate: (f: FetchFn, c: string) => Promise<number>): Promise<void> {
  clock.install();
  let n = 0;
  const f = spy<Parameters<FetchFn>, Promise<Res>>(async () => (++n === 1 ? reply(500) : reply(200, 5)));
  assert.equal(await getRate(f, 'USD'), 5); // chờ trước khi đẩy đồng hồ
}`, fails: 'Bản đúng' }
      ],
      after: 'Vitest làm y hệt với `vi.useFakeTimers()` và `await vi.advanceTimersByTimeAsync(499)`. Ở dự án thật, thay `fetchFn` giả bằng MSW để cả phần tạo URL và đọc JSON cũng được chạy thật.'
    }]
  }
});
