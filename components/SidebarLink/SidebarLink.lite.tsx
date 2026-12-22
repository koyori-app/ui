import { Show, Slot } from '@builder.io/mitosis';
import styles from './sidebar-link.module.css';

export interface SidebarLinkProps {
  label: string;
  href: string;
  current?: boolean;
  disabled?: boolean;
  badge?: string;
  /** 取り消せない操作への入口（削除など）を赤い文字で示す。 */
  tone?: 'danger';
  /** React: rendered icon. Vue: use the icon slot. */
  icon?: any;
}

export default function SidebarLink(props: SidebarLinkProps) {
  return (
    <a class={styles.link} data-hover-item="" href={props.disabled ? undefined : props.href}
      data-tone={props.tone}
      aria-current={props.current ? 'page' : undefined} aria-disabled={props.disabled || undefined}
      role={props.disabled ? 'link' : undefined} tabIndex={props.disabled ? -1 : undefined}
    >
      <span class={styles.icon} aria-hidden="true"><Slot name="icon" /></span>
      <span class={styles.label}>{props.label}</span>
      <Show when={props.badge !== undefined}><span class={styles.badge}>{props.badge}</span></Show>
    </a>
  );
}
