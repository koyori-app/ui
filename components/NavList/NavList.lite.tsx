import { onMount, onUnMount, useRef } from '@builder.io/mitosis';
import highlights from '../shared/highlight.module.css';
import { listenToSidebar } from '../Sidebar/sidebar';
import sidebar from '../Sidebar/sidebar.module.css';
import styles from './nav-list.module.css';

export interface NavListProps {
  /** Accessible name of this navigation landmark. */
  label: string;
  children?: any;
}

// Sidebar の項目の並びだけを取り出したもの。面・幅・ヘッダーを持たず、ホバーの帯は Sidebar と同じ規則と処理で動かす。
export default function NavList(props: NavListProps) {
  const itemsRef = useRef<HTMLDivElement | null>(null);
  let cleanupRef = useRef<(() => void) | null>(null);
  onMount(() => { cleanupRef = listenToSidebar(itemsRef); });
  onUnMount(() => cleanupRef?.());

  return (
    <nav class={styles.root} aria-label={props.label}>
      <div ref={itemsRef!} class={`${sidebar.items} ${styles.list}`} data-hover-group="">
        <span class={sidebar.highlightClip} aria-hidden="true">
          <span class={highlights.highlight} data-hover-highlight="" />
        </span>
        {props.children}
      </div>
    </nav>
  );
}
