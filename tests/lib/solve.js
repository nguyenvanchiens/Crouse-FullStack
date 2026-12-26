/* Làm một bài tập trên trang như người học: đọc đáp án từ dữ liệu rồi thao tác trên giao diện.
 * wrong = true: nộp bài chưa làm (hoặc chọn sai) để xem phản hồi. */
async function setEditor(page, box, text) {
  const ed = box.locator('.cm-content');
  await ed.waitFor();
  await ed.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.evaluate((t) => { const d = new DataTransfer(); d.setData('text/plain', t); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, text);
}

async function solve(page, box, ex, { wrong = false } = {}) {
  const run = box.locator('[data-x="run"]');
  if (['code', 'sql', 'bash', 'write'].includes(ex.type)) {
    if (!wrong) await setEditor(page, box, ex.solution);
    else await box.locator('.cm-content').waitFor();
    return run.click();
  }
  if (ex.type === 'predict') {
    const inputs = box.locator('.ask input, .ask textarea');
    for (let i = 0; i < ex.ask.length; i++) await inputs.nth(i).fill(wrong ? 'zz' : String(ex.ask[i].a));
    return run.click();
  }
  if (ex.type === 'order') {
    const n = ex.items.length;
    for (let i = 0; i < n; i++) await box.locator(`[data-add="${wrong ? n - 1 - i : i}"]`).click();
    await run.click();
    if (wrong) for (let i = 0; i < n; i++) await box.locator('[data-del]').first().click();
    return;
  }
  if (ex.type === 'review') {
    const lines = wrong ? [Object.keys(ex.fine || {})[0] || 1] : ex.bugs.map((b) => b.at[0]);
    for (const l of lines) await box.locator(`[data-l="${l}"]`).click();
    await run.click();
    if (wrong) for (const l of lines) await box.locator(`[data-l="${l}"]`).click();
    return;
  }
  if (ex.type === 'classify') {
    const rows = box.locator('.cls > li');
    for (let i = 0; i < ex.items.length; i++) await rows.nth(i).locator('label').nth(wrong ? (ex.items[i].a + 1) % ex.buckets.length : ex.items[i].a).click();
    return run.click();
  }
  if (ex.type === 'explain') {
    await box.locator('textarea.write').fill(wrong ? 'Quá ngắn' : ex.sample);
    await run.click();
    if (wrong) return;
    for (const c of await box.locator('.self input').all()) await c.check();
    return run.click();
  }
  if (ex.type === 'diagnose') {
    for (let s = 0; s < ex.steps.length; s++) {
      const step = box.locator('.dg-step').nth(s);
      if (wrong) for (let k = 0; k < ex.steps[s].options.length; k++) if (!ex.steps[s].options[k].ok) await step.locator(`[data-k="${k}"]`).click();
      await step.locator(`[data-k="${ex.steps[s].options.findIndex((o) => o.ok)}"]`).click();
    }
    if (wrong) await box.locator('[data-again]').click();
  }
}
module.exports = { solve, setEditor };
