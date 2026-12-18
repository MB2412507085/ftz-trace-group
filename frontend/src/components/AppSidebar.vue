<template>
  <aside class="sidebar">
    <div class="brand">
      <img src="/sanya-logo.png" alt="三亚学院" class="brand-logo-img" />
      <div>
        <div class="brand-title">自贸港溯源链</div>
        <div class="brand-sub">跨境商品溯源与存证平台</div>
      </div>
    </div>

    <el-menu :default-active="route.path" router>
      <el-menu-item index="/monitor">
        <el-icon><Monitor /></el-icon>
        <span>联盟链节点监控</span>
      </el-menu-item>
      <el-menu-item index="/flow">
        <el-icon><EditPen /></el-icon>
        <span>跨境流转与存证</span>
      </el-menu-item>
      <el-menu-item index="/query">
        <el-icon><Search /></el-icon>
        <span>溯源查询与验真</span>
      </el-menu-item>
    </el-menu>

    <div class="sidebar-foot" @click="checkHealth" title="点击重新检测">
      <span class="dot" :class="backendOnline ? 'on' : 'off'"></span>
      后端 4100：{{ backendOnline ? '已连接' : '未连接' }}
      <div style="margin-top: 6px; font-size: 11px;">4 节点联盟链 · PoW + P2P</div>
    </div>
  </aside>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { requestJson } from '../api/http.js';

const route = useRoute();
const backendOnline = ref(false);

async function checkHealth() {
  try {
    const r = await requestJson('/api/health');
    backendOnline.value = !!(r && r.status === 'ok');
  } catch {
    backendOnline.value = false;
  }
}

onMounted(checkHealth);
</script>
