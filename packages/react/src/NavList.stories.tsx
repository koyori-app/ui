import type { Meta, StoryObj } from '@storybook/react-vite';
import { NavList, SidebarLink } from './index';

const meta = {
  title: 'Components/NavList',
  component: NavList,
  args: { label: 'アカウント設定' },
} satisfies Meta<typeof NavList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => <div style={{ width: 240 }}>
    <NavList {...args}>
      <SidebarLink label="プロフィール" href="#profile" current />
      <SidebarLink label="環境設定" href="#preferences" />
      <SidebarLink label="通知" href="#notifications" disabled />
      <SidebarLink label="セキュリティ" href="#security" />
    </NavList>
  </div>,
};
