<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">溯源查询与验真</h2>
        <p class="page-sub">输入溯源码，查看该商品完整的跨境流转时间轴与签名验真结果</p>
      </div>
    </div>

    <el-card shadow="never" style="border-radius: 14px" class="mt">
      <div style="display: flex; gap: 12px; align-items: center">
        <el-input
          v-model="code"
          placeholder="输入溯源码，如 FTZ-2026-0001"
          clearable
          style="max-width: 460px"
          @keyup.enter="search"
        >
          <template #prepend>溯源码</template>
        </el-input>
        <el-button type="primary" :loading="loading" @click="search">查询溯源</el-button>
      </div>
    </el-card>

    <template v-if="result">
      <el-card shadow="never" style="border-radius: 14px" class="mt">
        <template #header>
          <div style="display: flex; justify-content: space-between; align-items: center">
            <span class="card-title">商品档案</span>
            <el-tag :type="result.ledgerStatus && result.ledgerStatus.valid ? 'success' : 'danger'" size="small">
              链状态：{{ result.ledgerStatus && result.ledgerStatus.valid ? '校验通过' : '异常' }}
            </el-tag>
          </div>
        </template>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="溯源码"><span class="mono">{{ result.traceCode }}</span></el-descriptions-item>
          <el-descriptions-item label="商品名称">{{ result.product.productName }}</el-descriptions-item>
          <el-descriptions-item label="原产地">{{ result.product.origin || '-' }}</el-descriptions-item>
          <el-descriptions-item label="规格">{{ result.product.spec || '-' }}</el-descriptions-item>
          <el-descriptions-item label="批次号">{{ result.product.batchNo || '-' }}</el-descriptions-item>
          <el-descriptions-item label="流转记录">{{ result.stats.total }} 条 · 签名通过 {{ result.stats.verifiedSignature }} 条</el-descriptions-item>
        </el-descriptions>
      </el-card>

      <el-card shadow="never" style="border-radius: 14px" class="mt">
        <template #header>
          <span class="card-title">跨境流转时间轴（{{ result.timeline.length }} 条上链记录）</span>
        </template>

        <el-timeline v-if="result.timeline.length">
          <el-timeline-item
            v-for="(item, idx) in result.timeline"
            :key="item.blockIndex + '-' + idx"
            :timestamp="fmtTime(item.occurredAt)"
            placement="top"
            :type="item.signatureValid === true ? 'primary' : 'danger'"
          >
            <div class="timeline-item">
              <div class="timeline-head">
                <span class="timeline-stage">{{ item.stageName || item.stage }}</span>
                <el-tag size="small" effect="plain">{{ item.operatorName || item.operatorRole }}</el-tag>
                <el-tag v-if="item.docHash" size="small" type="info" effect="plain">含单证存证</el-tag>
                <el-tag size="small" :type="item.signatureValid ? 'success' : 'danger'" effect="plain">
                  {{ item.signatureValid ? '签名有效' : (item.hasSignature ? '签名异常' : '无签名') }}
                </el-tag>
              </div>
              <div class="timeline-meta">
                <div>📍 {{ item.location }}</div>
                <div v-if="item.docName" class="mono">📎 {{ item.docName }} · {{ (item.docHash || '').slice(0, 24) }}…</div>
                <div v-if="item.remark">📝 {{ item.remark }}</div>
                <div class="mono">区块 #{{ item.blockIndex }} · {{ (item.blockHash || '').slice(0, 24) }}…</div>
              </div>
            </div>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-else description="该溯源码暂无链上流转记录" />
      </el-card>
    </template>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { queryTrace } from '../api/index.js';

const route = useRoute();
const code = ref('');
const loading = ref(false);
const result = ref(null);

function fmtTime(ts) {
  if (!ts) return '-';
  return new Date(ts).toLocaleString('zh-CN', { hour12: false });
}

async function search() {
  if (!code.value.trim()) {
    ElMessage.warning('请输入溯源码');
    return;
  }
  loading.value = true;
  try {
    result.value = await queryTrace(code.value.trim());
  } catch (err) {
    result.value = null;
    ElMessage.error(err.message);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  if (route.query.code) {
    code.value = String(route.query.code);
    search();
  }
});
</script>
