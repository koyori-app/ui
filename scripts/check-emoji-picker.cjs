// Run after pnpm build-storybook. See README for the external Playwright setup.
// EMOJI_PICKER_TEST_FRAMEWORK=vue などで片方だけを検証できる。
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync, readFileSync, readdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const compiled = mkdtempSync(join(tmpdir(), 'koyori-emoji-picker-'));
let emojiPicker;
let iconPicker;
try {
  execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '--ignoreConfig',
    '--module', 'commonjs', '--target', 'ES2022', '--skipLibCheck', '--outDir', compiled,
    resolve(root, 'components/EmojiPicker/emoji-picker.ts')], { stdio: 'inherit' });
  emojiPicker = require(join(compiled, 'EmojiPicker/emoji-picker.js'));
  iconPicker = require(join(compiled, 'IconPicker/icon-picker.js'));
} finally {
  rmSync(compiled, { recursive: true, force: true });
}
const { emojiGroups, selectedGroup, focusStop, searchEmojis, groupEmojis, visibleEmojis } = emojiPicker;
const { nextIndex } = iconPicker;

const emojis = [
  { unicode: '😀', label: 'にっこり笑う', tags: ['スマイル', '笑顔'], group: 0, hexcode: '1F600' },
  { unicode: '🐱', label: 'Cat Face', tags: ['ねこ'], group: 3 },
  { unicode: '🐶', label: '犬の顔', group: 3 },
  { unicode: '🇦', label: '地域指標 A', tags: ['a'] },
];
const groups = [{ order: 0, message: 'スマイリーと感情' }, { order: 2, message: 'コンポーネント' }, { order: 3, message: '動物と自然' }];
const unicodes = (list) => list.map((emoji) => emoji.unicode);

assert.deepEqual(emojiGroups(groups, emojis), [{ value: '0', label: 'スマイリーと感情', icon: '😀' }, { value: '3', label: '動物と自然', icon: '🐱' }], '絵文字の無い分類は出さず、アイコンは分類の最初の絵文字');
assert.deepEqual(emojiGroups([groups[2], groups[0]], emojis).map((group) => group.value), ['3', '0'], '分類の並びは groups の順');
assert.deepEqual(emojiGroups([], emojis), []);
assert.equal(selectedGroup(emojiGroups(groups, emojis), '3'), '3');
assert.equal(selectedGroup(emojiGroups(groups, emojis), ''), '0', '未選択なら先頭');
assert.equal(selectedGroup(emojiGroups(groups, emojis), '2'), '0', '出していない分類なら先頭');
assert.equal(selectedGroup([], ''), undefined, '分類が無ければ選ばない');
assert.equal(focusStop(emojiGroups(groups, emojis), '3', '0'), '3', 'フォーカスのある分類が入口');
assert.equal(focusStop(emojiGroups(groups, emojis), '', '3'), '3', '分類の外では選んでいる分類が入口');
assert.equal(focusStop(emojiGroups([groups[0]], emojis), '3', '0'), '0', 'フォーカスのあった分類が消えたら、選んでいる分類を入口に戻す');

assert.equal(searchEmojis(emojis, ''), emojis, '空の検索語は全件');
assert.equal(searchEmojis(emojis, '  '), emojis, '空白だけも全件');
assert.deepEqual(unicodes(searchEmojis(emojis, ' cAT ')), ['🐱'], '前後の空白と大文字小文字を無視して label を探す');
assert.deepEqual(unicodes(searchEmojis(emojis, 'ね')), ['🐱'], 'tags の部分一致');
assert.deepEqual(unicodes(searchEmojis(emojis, '犬')), ['🐶'], 'tags が無い要素も label で見つかる');
assert.deepEqual(unicodes(searchEmojis(emojis, '地域指標 a')), ['🇦'], 'group が無い要素も検索で見つかる');
assert.deepEqual(unicodes(searchEmojis(emojis, '笑')), ['😀'], 'label と tags の両方に当たっても 1 回だけ');
assert.deepEqual(searchEmojis(emojis, 'zzz'), [], '該当なし');
assert.deepEqual(searchEmojis([], 'a'), []);

assert.deepEqual(unicodes(groupEmojis(emojis, '3')), ['🐱', '🐶']);
assert.deepEqual(groupEmojis(emojis, '2'), []);
assert.deepEqual(groupEmojis(emojis, 'undefined'), [], 'group が無い要素はどの分類にも出ない');

assert.deepEqual(visibleEmojis(emojis, '', '0', -1, undefined), [{ unicode: '😀', label: 'にっこり笑う', stop: true }], '表示に使わないフィールドは持ち込まない');
assert.deepEqual(unicodes(visibleEmojis(emojis, 'ねこ', '0', -1, undefined)), ['🐱'], '検索中は分類を問わない');
assert.deepEqual(unicodes(visibleEmojis(emojis, '', undefined, -1, undefined)), ['😀', '🐱', '🐶', '🇦'], '分類が無ければ全件');
assert.deepEqual(visibleEmojis(emojis, 'zzz', '3', -1, undefined), []);
const duplicated = [...emojis, { unicode: '🐱', label: '別名の猫', tags: ['ねこ'], group: 3 }];
assert.deepEqual(visibleEmojis(duplicated, '', '3', -1, '🐱').map((item) => [item.label, item.stop]), [['Cat Face', true], ['犬の顔', false]], '同じ絵文字は最初の 1 つだけ並べ、選択中と入口も 1 つ');
assert.deepEqual(visibleEmojis(duplicated, 'ねこ', '0', -1, undefined).map((item) => item.label), ['Cat Face'], '検索でも最初に出てきたものを残す');
const stop = (...args) => visibleEmojis(...args).findIndex((item) => item.stop);
assert.equal(stop(emojis, '', '3', -1, undefined), 0, 'Tab の入口は先頭');
assert.equal(stop(emojis, '', '3', -1, '🐶'), 1, '現在の絵文字があればそこが入口');
assert.equal(stop(emojis, '', '3', -1, '😀'), 0, '一覧に無い現在値なら先頭');
assert.equal(stop(emojis, '', '3', 1, '🐱'), 1, '移動したあとはその位置');
assert.equal(stop(emojis, '', '3', 9, undefined), 1, '候補が減ったら末尾に寄せ、入口を残す');
assert.equal(visibleEmojis(emojis, '', '3', -1, undefined).filter((item) => item.stop).length, 1, '入口はひとつだけ');

// キー移動は IconPicker と同じ計算。10 件 / 4 列: 0 1 2 3 / 4 5 6 7 / 8 9
assert.equal(nextIndex(1, 'ArrowDown', 4, 10), 5);
assert.equal(nextIndex(5, 'ArrowDown', 4, 10), 9);
assert.equal(nextIndex(6, 'ArrowDown', 4, 10), 6, '最後の行が短くて下が無ければ止まる');
assert.equal(nextIndex(0, 'ArrowRight', 4, 0), -1, '該当なしでは移動しない');

// emojibase のデータをそのまま渡せる。
const compact = require('emojibase-data/ja/compact.json');
const messages = require('emojibase-data/ja/messages.json');
assert.deepEqual(emojiGroups(messages.groups, compact).map((group) => group.label), messages.groups.map((group) => group.message), 'messages.json の groups が分類になる');
assert.equal(groupEmojis(compact, '0')[0].unicode, '😀');
assert.deepEqual(emojiGroups(messages.groups, compact).map((group) => group.icon), messages.groups.map((group) => groupEmojis(compact, String(group.order))[0].unicode));
assert(unicodes(searchEmojis(compact, '猫')).includes('🐱'));

const read = (path) => readFileSync(resolve(root, path), 'utf8');
for (const [name, path] of [['Vue', 'packages/vue/src/generated/components/EmojiPicker/EmojiPicker.vue'], ['React', 'packages/react/src/generated/components/EmojiPicker/EmojiPicker.tsx']]) {
  const source = read(path);
  assert.match(source, /aria-pressed/, `${name} 版は選択中の候補を伝える`);
  assert.match(source, /role="toolbar"/, `${name} 版は分類をツールバーにまとめる`);
  assert.match(source, /aria-orientation="vertical"/, `${name} 版の分類は縦のツールバー`);
  assert.match(source, /<Tooltip/, `${name} 版は分類名を Tooltip で見せる`);
  assert.doesNotMatch(source, /tabpanel|tablist/, `${name} 版は分類の絞り込みにタブの意味論を使わない`);
  assert.match(source, /type="search"/, `${name} 版に検索欄がある`);
  assert.match(source, /nextIndex/, `${name} 版も IconPicker と同じ移動の計算を通す`);
}
console.log('EmojiPicker の分類・検索の絞り込み、Tab の入口、キー移動、生成物を確認しました。');

const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const port = process.env.EMOJI_PICKER_TEST_PORT || '16332';
const base = `http://127.0.0.1:${port}`;
const server = spawn('python3', ['-u', '-m', 'http.server', port, '--bind', '127.0.0.1', '--directory', root], { stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
(async () => {
  try {
    // 自分が立てたサーバーの起動だけを待つ。別のポートの取り違えを避ける。
    await new Promise((ready, fail) => {
      let errors = '';
      const timeout = setTimeout(() => fail(new Error(`Server ${port} did not start: ${errors}`)), 5000);
      server.stderr.on('data', (chunk) => { errors += chunk; });
      server.once('error', (error) => { clearTimeout(timeout); fail(error); });
      server.once('exit', (code) => { clearTimeout(timeout); fail(new Error(`Server ${port} exited (${code}): ${errors}`)); });
      server.stdout.on('data', (chunk) => { if (chunk.toString().includes('Serving HTTP')) { clearTimeout(timeout); ready(); } });
    });
    const axe = readdirSync(resolve(root, 'node_modules/.pnpm')).find((name) => name.startsWith('axe-core@'));
    assert(axe, 'Storybook が入れた axe-core を使う');
    const axeSource = readFileSync(resolve(root, `node_modules/.pnpm/${axe}/node_modules/axe-core/axe.min.js`), 'utf8');
    browser = await chromium.launch({ headless: true });

    // Story と同じく component の分類は外す。
    const shown = messages.groups.filter((group) => group.key !== 'component').map((group) => group.message);
    const labelsOf = (list) => list.map((emoji) => emoji.label);
    const frameworks = ['react', 'vue'].filter((name) => !process.env.EMOJI_PICKER_TEST_FRAMEWORK || name === process.env.EMOJI_PICKER_TEST_FRAMEWORK);
    assert(frameworks.length, 'EMOJI_PICKER_TEST_FRAMEWORK は vue か react');
    for (const framework of frameworks) {
      const page = await browser.newPage({ viewport: { width: 800, height: 700 } });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
      const search = page.getByRole('searchbox', { name: '絵文字を検索' });
      const toolbar = page.getByRole('toolbar', { name: '絵文字の分類' });
      const categories = toolbar.getByRole('button');
      const grid = page.getByRole('group', { name: '絵文字の候補' });
      const options = grid.getByRole('button');
      const output = page.locator('output');
      const status = page.locator('#storybook-root p[role="status"]');
      const waitCount = (count) => page.waitForFunction((expected) => document.querySelectorAll('[aria-label="絵文字の候補"] button').length === expected, count);
      const story = async (name) => {
        await page.goto(`${base}/packages/${framework}/storybook-static/iframe.html?id=components-emojipicker--${name}&viewMode=story`);
        await search.waitFor();
      };
      const a11y = async () => {
        // Keep our instance separate from the addon, which may replace window.axe.
        await page.addScriptTag({ content: `${axeSource}\nwindow.emojiPickerAxe = window.axe;` });
        const violations = await page.evaluate(async () => (await window.emojiPickerAxe.run(document.querySelector('#storybook-root'))).violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) })));
        assert.deepEqual(violations, []);
      };
      const labels = () => options.evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
      const pressed = (list = options) => list.evaluateAll((buttons) => buttons.filter((button) => button.getAttribute('aria-pressed') === 'true').map((button) => button.getAttribute('aria-label') ?? button.textContent));
      const stops = () => categories.evaluateAll((buttons) => buttons.filter((button) => button.tabIndex === 0).map((button) => button.getAttribute('aria-label')));
      const names = () => categories.evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')));
      const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent);

      await story('default');
      assert.deepEqual(await names(), shown, '分類は分類名で読み上げる');
      assert.deepEqual(await categories.allInnerTexts(), messages.groups.filter((group) => group.key !== 'component').map((group) => groupEmojis(compact, String(group.order))[0].unicode), '見た目は分類の最初の絵文字');
      const box = async (locator) => locator.evaluate((el) => { const { x, height } = el.getBoundingClientRect(); return { x, height, scrolls: el.scrollHeight > el.clientHeight }; });
      const [column, list] = [await box(toolbar), await box(grid)];
      assert(column.x < list.x && column.height === list.height && !column.scrolls, '分類は一覧の左に同じ高さで並び、標準の 9 分類はスクロール無しで収まる');
      assert.deepEqual(await pressed(categories), ['スマイリーと感情'], '最初の分類を選んでいる');
      assert.deepEqual(await stops(), ['スマイリーと感情'], 'Tab で届く分類は選んでいるものだけ');
      const smileys = groupEmojis(compact, '0');
      assert.deepEqual(await labels(), labelsOf(smileys), '最初の分類の絵文字を、名前で読み上げる');
      assert.equal(await options.first().innerText(), '😀', '見た目は絵文字だけ');
      assert.equal(await page.locator('#storybook-root [role="tablist"], #storybook-root [role="tab"], #storybook-root [role="tabpanel"]').count(), 0, 'タブの意味論は使わない');
      assert.deepEqual(await pressed(), [], 'value が無ければどれも押されていない');
      await a11y();

      // 検索欄 → 分類 → 一覧 の順に Tab で入る。分類は縦なので ↑ ↓ / Home / End で移り、Enter で選ぶ。
      await search.focus();
      await page.keyboard.press('Tab');
      assert.equal(await focused(), 'スマイリーと感情');
      const tooltip = page.getByRole('tooltip');
      await tooltip.waitFor();
      assert.equal(await tooltip.innerText(), 'スマイリーと感情', 'フォーカスした分類の名前を Tooltip で見せる');
      assert.equal(await page.evaluate(() => document.getElementById(document.activeElement.getAttribute('aria-describedby'))?.textContent), 'スマイリーと感情');
      await page.keyboard.press('ArrowDown');
      assert.equal(await focused(), '人と体');
      assert.equal(await tooltip.innerText(), '人と体', 'Tooltip も移った分類に替わる');
      assert.deepEqual(await pressed(categories), ['スマイリーと感情'], '矢印では選ばない');
      assert.deepEqual(await stops(), ['人と体'], '分類の中ではフォーカスのあるボタンだけが Tab で届く');
      await page.keyboard.press('ArrowRight');
      assert.equal(await focused(), '人と体', '縦並びなので ← → では動かない');
      await page.keyboard.press('End');
      assert.equal(await focused(), shown.at(-1));
      await page.keyboard.press('ArrowDown');
      assert.equal(await focused(), shown.at(-1), '末尾では止まる');
      await page.keyboard.press('Home');
      assert.equal(await focused(), shown[0]);
      await page.keyboard.press('ArrowUp');
      assert.equal(await focused(), shown[0], '先頭では止まる');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      const people = labelsOf(groupEmojis(compact, '1'));
      await waitCount(people.length);
      assert.deepEqual(await pressed(categories), ['人と体'], 'Enter で分類を選ぶ');
      assert.deepEqual(await labels(), people, '分類を切り替えると一覧が替わる');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Tab');
      assert.equal(await focused(), people[0], '選ばずに移った分類からも、Tab で一覧の先頭へ出る');
      assert.deepEqual(await stops(), ['人と体'], '分類から出たら、Tab で届くのは選んでいる分類に戻る');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await focused(), '人と体');
      await page.keyboard.press('Tab');
      assert.equal(await focused(), people[0]);

      // 矢印は IconPicker と同じ。↑ ↓ は実際の列数ぶん動く。
      const columns = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
      assert(columns > 1 && columns < people.length, '折り返しが起きる幅で確かめる');
      await page.keyboard.press('ArrowRight');
      assert.equal(await focused(), people[1]);
      await page.keyboard.press('ArrowDown');
      assert.equal(await focused(), people[1 + columns], '1 行ぶん下へ');
      await page.keyboard.press('End');
      assert.equal(await focused(), people.at(-1));
      assert(await grid.evaluate((el) => el.scrollTop > 0), '末尾まで一覧の中がスクロールする');
      await page.keyboard.press('Home');
      assert.equal(await focused(), people[0]);
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      assert.equal(await output.innerText(), groupEmojis(compact, '1')[1].unicode, 'Enter で onSelect に絵文字を渡す');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await focused(), '人と体', '一覧の Tab の入口はひとつだけで、戻ると選んでいる分類へ出る');

      // 検索中は全分類が対象で、分類の列は出したまま、どれも押されていない。
      await search.fill('猫');
      const cats = searchEmojis(compact, '猫');
      assert(new Set(cats.map((emoji) => emoji.group)).size > 1, '複数の分類にまたがる語で確かめる');
      await waitCount(cats.length);
      assert.deepEqual(await labels(), labelsOf(cats));
      assert.deepEqual(await names(), shown, '検索中も分類の列を出したままにする');
      assert.deepEqual(await pressed(categories), [], '検索中はどの分類も押されていない');
      await a11y();
      await page.keyboard.press('Tab');
      assert.deepEqual(await stops(), ['人と体'], '検索中も Tab で届く分類は選んでいたもの');
      assert.equal(await focused(), '人と体', '検索欄から分類へ');
      await page.keyboard.press('Tab');
      assert.equal(await focused(), cats[0].label, '分類から一覧の先頭へ');
      await page.keyboard.press('Space');
      assert.equal(await output.innerText(), cats[0].unicode, 'Space でも選べる');

      await search.fill('  地域指標 A ');
      await waitCount(1);
      assert.deepEqual(await labels(), ['地域指標 A'], '前後の空白を無視し、分類の無い絵文字も見つかる');
      await search.fill('該当しない語');
      await waitCount(0);
      assert.equal(await status.innerText(), '該当する絵文字はありません');
      await a11y();

      await search.fill('');
      await waitCount(people.length);
      assert.equal(await status.innerText(), '', '該当なしの表示を消す');
      assert.deepEqual(await pressed(categories), ['人と体'], '検索をやめると分類に戻り、選んでいた分類を保つ');

      // 検索中に分類を押すと、検索語を消してその分類に切り替える。
      await search.fill('猫');
      await waitCount(cats.length);
      await categories.nth(2).click();
      const animals = labelsOf(groupEmojis(compact, '3'));
      await waitCount(animals.length);
      assert.equal(await search.inputValue(), '', '検索語を消す');
      assert.deepEqual(await pressed(categories), [shown[2]], '押した分類に切り替える');
      assert.deepEqual(await labels(), animals);

      // value があれば選択中を示し、Tab の入口もそこになる。
      await story('controlled');
      assert.deepEqual(await pressed(), ['目がハートの笑顔']);
      await search.focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      assert.equal(await focused(), '目がハートの笑顔', '一覧には現在の絵文字から入る');
      await options.first().click();
      assert.deepEqual(await pressed(), ['にっこり笑う'], '選び直しても選択はひとつ');
      assert.equal(await output.innerText(), '😀');
      await a11y();

      assert.deepEqual(errors, []);
      await page.close();
      console.log(`${framework}: EmojiPicker の分類の縦の列とアイコン・Tooltip、分類の切り替え、検索と検索中の分類、該当なし、分類と一覧の Tab の順と矢印・Home/End、Enter/Space での選択、value、axe を確認しました。`);
    }
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
