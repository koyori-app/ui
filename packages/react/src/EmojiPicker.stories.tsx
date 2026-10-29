import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import emojis from 'emojibase-data/ja/compact.json';
import messages from 'emojibase-data/ja/messages.json';
import { EmojiPicker } from './index';

/* 肌の色などの部品は単独で選ぶものではないので、分類から外す。検索では見つかる。 */
const groups = messages.groups.filter(group => group.key !== 'component');

const meta = {
  title: 'Components/EmojiPicker',
  component: EmojiPicker,
  parameters: { layout: 'padded' },
  args: { id: 'emoji-picker', emojis, groups },
  render: args => <div style={{ width: 360 }}><EmojiPicker {...args} /></div>,
} satisfies Meta<typeof EmojiPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/* 選んだ絵文字はアプリ側が持つ。controlled のときだけ value に戻して選択中を示す。 */
function Example({ controlled = false, ...args }: React.ComponentProps<typeof EmojiPicker> & { controlled?: boolean }) {
  const [value, setValue] = useState(args.value);
  return <div style={{ display: 'grid', gap: 12, width: 360 }}>
    <EmojiPicker {...args} value={controlled ? value : undefined} onSelect={setValue} />
    <p>選んだ絵文字: <output>{value ?? 'なし'}</output></p>
  </div>;
}

export const Default: Story = { render: args => <Example {...args} /> };
export const Controlled: Story = { args: { value: '😍' }, render: args => <Example {...args} controlled /> };
