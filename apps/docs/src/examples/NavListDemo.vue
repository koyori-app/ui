<script setup lang="ts">
import { NavList, SidebarLink } from '@koyori-app/ui-vue';
import '@koyori-app/ui-vue/style.css';
</script>

<template>
  <div style="width: 240px">
    <NavList label="アカウント設定のデモ">
      <SidebarLink label="プロフィール" href="#nav-list-profile" current />
      <SidebarLink label="環境設定" href="#nav-list-preferences" />
      <SidebarLink label="通知" href="#notifications" disabled />
      <SidebarLink label="セキュリティ" href="#nav-list-security" />
    </NavList>
  </div>
</template>
