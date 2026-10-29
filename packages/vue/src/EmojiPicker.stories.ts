import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { ref } from 'vue';
import emojis from 'emojibase-data/ja/compact.json';
import messages from 'emojibase-data/ja/messages.json';
import { EmojiPicker, type EmojiPickerProps } from './index';

/* 肌の色などの部品は単独で選ぶものではないので、分類から外す。検索では見つかる。 */
const groups = messages.groups.filter(group => group.key !== 'component');

/* 選んだ絵文字はアプリ側が持つ。controlled のときだけ value に戻して選択中を示す。 */
const example = (args: EmojiPickerProps, controlled = false) => ({
  components: { EmojiPicker },
  setup() {
    const value = ref(args.value);
    return { args, value, controlled, select(emoji: string) { value.value = emoji; } };
  },
  template: `<div style="display: grid; gap: 12px; width: 360px">
    <EmojiPicker v-bind="args" :value="controlled ? value : undefined" :on-select="select" />
    <p>選んだ絵文字: <output>{{ value ?? 'なし' }}</output></p>
  </div>`,
});

const meta = {
  title: 'Components/EmojiPicker',
  component: EmojiPicker,
  parameters: { layout: 'padded' },
  args: { id: 'emoji-picker', emojis, groups },
  render: args => ({ components: { EmojiPicker }, setup: () => ({ args }), template: '<div style="width: 360px"><EmojiPicker v-bind="args" /></div>' }),
} satisfies Meta<typeof EmojiPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: args => example(args) };
export const Controlled: Story = { args: { value: '😍' }, render: args => example(args, true) };
