import { For, Show, onMount, onUnMount, useRef, useStore } from '@builder.io/mitosis';
import Input from '../Input/Input.lite';
import { nextIndex } from '../IconPicker/icon-picker';
import { listenToSidebar } from '../Sidebar/sidebar';
import Tooltip from '../Tooltip/Tooltip.lite';
import highlights from '../shared/highlight.module.css';
import { emojiGroups, focusStop, selectedGroup, visibleEmojis } from './emoji-picker';
import styles from './emoji-picker.module.css';

export interface EmojiPickerProps {
  /** 分類のツールチップの id の元。ページ内で一意で、サーバーとクライアントの描画で同じ値にする。 */
  id: string;
  /** emojibase-data/<locale>/compact.json をそのまま渡せる。ほかのフィールドは無視する。 */
  emojis: { unicode: string; label: string; tags?: string[]; group?: number }[];
  /** emojibase-data/<locale>/messages.json の groups をそのまま渡せる。並びが分類のボタンの順。 */
  groups: { order: number; message: string }[];
  /** 現在の絵文字。 */
  value?: string;
  onSelect?: (emoji: string) => void;
}

export default function EmojiPicker(props: EmojiPickerProps) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const groupsRef = useRef<HTMLDivElement | null>(null);
  let cleanupRef = useRef<(() => void) | null>(null);
  const state = useStore({
    query: '',
    group: '',
    /* 分類の中でフォーカスのあるボタン。外へ出たら空に戻し、Tab で届くのを選んでいる分類にする。 */
    groupFocus: '',
    activeIndex: -1,
    /* getter 同士を参照すると Vue の生成物で ref のまま渡るため、どれも props と state から計算する。 */
    get categories() {
      return emojiGroups(props.groups, props.emojis);
    },
    /* 検索中は分類を問わず探すので、どの分類も押されていない扱いにする。 */
    get selected() {
      return state.query.trim() ? '' : selectedGroup(emojiGroups(props.groups, props.emojis), state.group) ?? '';
    },
    get groupStop() {
      return focusStop(emojiGroups(props.groups, props.emojis), state.groupFocus, state.group);
    },
    /* React では getter が参照のたびに走るので、Tab の届く位置も候補と一緒に一度で決める。 */
    get items() {
      return visibleEmojis(props.emojis, state.query, selectedGroup(emojiGroups(props.groups, props.emojis), state.group), state.activeIndex, props.value);
    },
    search(value: string) {
      state.query = value;
      state.activeIndex = -1;
    },
    /* 検索中に押したら検索語を消して、その分類に切り替える。 */
    choose(value: string) {
      state.query = '';
      state.group = value;
      state.activeIndex = -1;
    },
    leaveGroups(event: { relatedTarget: EventTarget | null }) {
      if (!groupsRef?.contains(event.relatedTarget as Node | null)) state.groupFocus = '';
    },
    /* 一覧の列数は折り返しの結果なので、押された時点の実際の列を数える。分類は縦 1 列として ↑ ↓ だけで動く。 */
    navigate(event: { key: string; preventDefault(): void }, grid: boolean) {
      const root = grid ? gridRef : groupsRef;
      const keys = grid ? ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'] : ['ArrowUp', 'ArrowDown', 'Home', 'End'];
      if (!root || !keys.includes(event.key)) return;
      const buttons = Array.from(root.querySelectorAll('button'));
      const columns = grid ? getComputedStyle(root).gridTemplateColumns.split(' ').length : 1;
      const next = nextIndex(buttons.indexOf(document.activeElement as HTMLButtonElement), event.key, columns, buttons.length);
      if (next < 0) return;
      event.preventDefault();
      if (grid) state.activeIndex = next;
      buttons[next]?.focus();
    },
  });

  onMount(() => { cleanupRef = listenToSidebar(gridRef); });
  onUnMount(() => cleanupRef?.());

  return (
    <div class={styles.root}>
      <Input type="search" ariaLabel="絵文字を検索" placeholder="絵文字を検索" value={state.query}
        onValueChange={(value) => state.search(value)} />
      <div class={styles.body}>
        {/* 検索中も出したままにして、レイアウトを動かさない。分類が無ければ列ごと出さない。 */}
        <Show when={state.categories.length > 0}>
          <div ref={groupsRef!} class={styles.groups} role="toolbar" aria-label="絵文字の分類" aria-orientation="vertical"
            onKeyDown={(event) => state.navigate(event, false)}
          >
            <For each={state.categories}>
              {(category) => (
                <Tooltip key={category.value} id={`${props.id}-group-${category.value}`} content={category.label} placement="right">
                  <button type="button" class={styles.group} aria-label={category.label}
                    aria-pressed={state.selected === category.value}
                    tabIndex={state.groupStop === category.value ? 0 : -1}
                    onClick={() => state.choose(category.value)}
                    onFocus={() => {
                      state.groupFocus = category.value;
                    }}
                    onBlur={(event) => state.leaveGroups(event)}
                  >
                    <span aria-hidden="true">{category.icon}</span>
                  </button>
                </Tooltip>
              )}
            </For>
          </div>
        </Show>
        <div ref={gridRef!} class={styles.grid} role="group" aria-label="絵文字の候補" data-hover-group=""
          onKeyDown={(event) => state.navigate(event, true)}
        >
          <span class={highlights.highlight} data-hover-highlight="" aria-hidden="true" />
          <For each={state.items}>
            {(item, index) => (
              <button key={item.unicode} type="button" class={styles.emoji} aria-label={item.label} data-hover-item=""
                aria-pressed={props.value === item.unicode} tabIndex={item.stop ? 0 : -1}
                onClick={() => {
                  state.activeIndex = index;
                  props.onSelect?.(item.unicode);
                }}
              >
                <span aria-hidden="true">{item.unicode}</span>
              </button>
            )}
          </For>
        </div>
      </div>
      {/* 常に置いておき、文だけを差し替えて読み上げさせる。 */}
      <p class={styles.empty} role="status">{state.items.length ? '' : '該当する絵文字はありません'}</p>
    </div>
  );
}
