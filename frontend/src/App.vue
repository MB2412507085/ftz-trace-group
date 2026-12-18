<template>
  <el-container class="app-shell">
    <el-aside width="228px" class="app-sidebar">
      <AppSidebar />
    </el-aside>
    <el-main class="app-main">
      <router-view v-slot="{ Component }">
        <transition name="page-fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </el-main>
  </el-container>
</template>

<script setup>
import AppSidebar from './components/AppSidebar.vue';
</script>

<style scoped>
.app-shell {
  height: 100vh;
  background: transparent;
}
.app-sidebar {
  overflow: hidden;
  background: linear-gradient(180deg, #10243a 0%, #16324f 100%);
}
.app-main {
  padding: 22px 26px;
  background: transparent;
  overflow-y: auto;
}
</style>
