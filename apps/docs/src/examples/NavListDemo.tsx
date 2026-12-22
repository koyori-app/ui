import { NavList, SidebarLink } from '@koyori-app/ui-react';
import '@koyori-app/ui-react/style.css';

export default function NavListDemo() {
  return <div style={{ width: 240 }}>
    <NavList label="アカウント設定のデモ">
      <SidebarLink label="プロフィール" href="#nav-list-profile" current />
      <SidebarLink label="環境設定" href="#nav-list-preferences" />
      <SidebarLink label="通知" href="#notifications" disabled />
      <SidebarLink label="セキュリティ" href="#nav-list-security" />
    </NavList>
  </div>;
}
