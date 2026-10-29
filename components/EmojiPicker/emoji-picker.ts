/* 分類と検索の絞り込みはここに置き、ブラウザーなしで検証する。キー移動と Tab の届く位置は IconPicker と同じ計算を使う。 */
import { currentIndex } from '../IconPicker/icon-picker';

/* emojibase-data/<locale>/compact.json の要素と同じ形。ほかのフィールドは無視する。 */
export interface EmojiPickerItem {
  unicode: string;
  label: string;
  tags?: string[];
  /* EmojiPickerGroup の order と対応する。 */
  group?: number;
}

/* emojibase-data/<locale>/messages.json の groups の要素と同じ形。 */
export interface EmojiPickerGroup {
  order: number;
  message: string;
}

/* 分類のボタン。並びは groups の順で、絵文字が 1 つも無い分類は出さない。icon はその分類の最初の絵文字。 */
export function emojiGroups(groups: EmojiPickerGroup[], emojis: EmojiPickerItem[]) {
  const icons = new Map<number | undefined, string>();
  for (const emoji of emojis) if (!icons.has(emoji.group)) icons.set(emoji.group, emoji.unicode);
  return groups.filter((group) => icons.has(group.order)).map((group) => ({ value: String(group.order), label: group.message, icon: icons.get(group.order)! }));
}

/* 選んでいる分類の値。未選択や一覧に無い値なら先頭、分類が無ければ undefined。 */
export function selectedGroup(groups: { value: string }[], value: string) {
  return (groups.find((group) => group.value === value) ?? groups[0])?.value;
}

/* Tab で届く分類。フォーカスのある分類がまだあればそれ、更新で消えていれば選んでいる分類にして入口を残す。 */
export function focusStop(groups: { value: string }[], focus: string, value: string) {
  return groups.some((group) => group.value === focus) ? focus : selectedGroup(groups, value);
}

/* 全分類から、label か tags に検索語を含むものを探す。前後の空白と大文字小文字は無視し、空なら全件。 */
export function searchEmojis(emojis: EmojiPickerItem[], query: string) {
  const text = query.trim().toLowerCase();
  if (!text) return emojis;
  return emojis.filter((emoji) => emoji.label.toLowerCase().includes(text) || !!emoji.tags?.some((tag) => tag.toLowerCase().includes(text)));
}

/* 分類の値（order の文字列）に属するもの。group の無い絵文字はどの分類にも出ず、検索でだけ見つかる。 */
export function groupEmojis(emojis: EmojiPickerItem[], group: string) {
  return emojis.filter((emoji) => emoji.group !== undefined && String(emoji.group) === group);
}

/* 一覧に出す候補。検索語があるか分類が無ければ全分類から探す。stop は roving tabindex で Tab が届く 1 つ。
   同じ絵文字は最初の 1 つだけ並べる（IconPicker の uniqueEmojis と同じ）。key と選択中の表示が重ならないようにする。 */
export function visibleEmojis(emojis: EmojiPickerItem[], query: string, group: string | undefined, activeIndex: number, value: string | undefined) {
  const seen = new Set<string>();
  const items = (query.trim() || group === undefined ? searchEmojis(emojis, query) : groupEmojis(emojis, group))
    .filter((item) => !seen.has(item.unicode) && !!seen.add(item.unicode));
  const stop = currentIndex(activeIndex, items.map((item) => item.unicode), value, undefined);
  return items.map((item, index) => ({ unicode: item.unicode, label: item.label, stop: index === stop }));
}
