<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">联盟链节点监控</h2>
        <p class="page-sub">4 个业务方节点 · 实时状态 / 账本一致性 / 区块链浏览器</p>
      </div>
      <el-button type="primary" :loading="loading" @click="loadAll">刷新</el-button>
    </div>

    <el-alert
      v-if="errorMsg"
      :title="errorMsg"
      type="error"
      show-icon
      :closable="false"
      class="mt mb"
    />
    <el-alert
      v-else
      :title="summaryText"
      :type="allConsistent ? 'success' : 'warning'"
      show-icon
      :closable="false"
      class="mt mb"
    />

    <el-row :gutter="14">
      <el-col v-for="n in nodes" :key="n.role" :xs="24" :sm="12" :lg="6">
        <el-card class="node-card" shadow="hover" :class="{ offline: !n.online, invalid: n.online && !n.valid }">
          <div class="node-head">
            <div>
              <div class="node-name">{{ n.name }}</div>
              <div class="node-role">{{ n.role }} · API {{ n.apiPort || '-' }}</div>
            </div>
            <el-tag :type="!n.online ? 'info' : (n.valid ? 'success' : 'danger')" size="small">
              {{ !n.online ? '离线' : (n.valid ? '在线' : '异常') }}
            </el-tag>
          </div>

          <div class="node-stats">
            <div>
              <div class="stat-label">区块高度</div>
              <div class="stat-value">{{ n.online ? n.height : '-' }}</div>
            </div>
            <div>
              <div class="stat-label">P2P 邻居</div>
              <div class="stat-value">{{ n.online ? n.peerCount : '-' }}</div>
            </div>
          </div>

          <div class="hash-line">
            <span>最新哈希</span>
            <span class="mono">{{ n.online ? shortHash(n.latestHash) : '-' }}</span>
          </div>

          <div class="node-foot">
            <span>{{ n.online ? (n.valid ? '账本校验通过' : (n.reason || '校验异常')) : '无法连接' }}</span>
            <el-button size="small" :disabled="!n.online" @click="syncNode(n.role)">同步</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card class="mt" shadow="never" style="border-radius: 14px">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center">
          <span class="card-title">区块链账本浏览器</span>
          <span style="font-size: 12px; color: var(--app-muted)">
            来源：{{ ledgerSource || '-' }} · 共 {{ blocks.length }} 个区块
          </span>
        </div>
      </template>

      <el-table :data="blocks" max-height="430" v-loading="loading">
        <el-table-column type="expand">
          <template #default="{ row }">
            <pre class="mono" style="padding: 12px; background: #f8fafc; border-radius: 8px; overflow: auto">{{ JSON.stringify(row, null, 2) }}</pre>
          </template>
        </el-table-column>
        <el-table-column prop="index" label="高度" width="64" align="center" />
        <el-table-column label="区块哈希" min-width="180">
          <template #default="{ row }">
            <span class="mono" :title="row.hash">{{ shortHash(row.hash) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="上链时间" width="170">
          <template #default="{ row }">{{ fmtTime(row.timestamp) }}</template>
        </el-table-column>
        <el-table-column label="数据摘要" min-width="200">
          <template #default="{ row }">{{ summarize(row.data) }}</template>
        </el-table-column>
        <el-table-column prop="nonce" label="Nonce" width="80" align="right" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { fetchNodeStatus, fetchLedger, triggerNodeSync } from '../api/index.js';

const loading = ref(false);
const errorMsg = ref('');
const nodes = ref([]);
const blocks = ref([]);
const ledgerSource = ref('');
const allConsistent = ref(false);

const summaryText = computed(() => {
  if (!nodes.value.length) return '正在巡检节点…';
  const online = nodes.value.filter((n) => n.online).length;
  if (allConsistent.value) return '全网 ' + online + '/4 节点在线 · 最新区块哈希一致 · 整链校验通过';
  return '当前 ' + online + '/4 节点在线，存在离线或账本校验异常';
});

function shortHash(h) {
  if (!h) return '-';
  return h.length > 24 ? h.slice(0, 12) + '...' + h.slice(-8) : h;
}

function fmtTime(ts) {
  if (!ts) return '-';
  return new Date(ts).toLocaleString('zh-CN', { hour12: false });
}

function summarize(data) {
  if (!data) return '-';
  if (typeof data === 'string') return data;
  if (data.kind === 'GENESIS') return '创世区块 · ' + (data.chain || '');
  const parts = [];
  if (data.traceCode) parts.push(data.traceCode);
  if (data.stageName) parts.push(data.stageName);
  if (data.operatorRole) parts.push(data.operatorRole);
  return parts.length ? parts.join(' · ') : JSON.stringify(data).slice(0, 60);
}

async function loadAll() {
  loading.value = true;
  errorMsg.value = '';
  try {
    const [status, ledger] = await Promise.all([fetchNodeStatus(), fetchLedger()]);
    nodes.value = status.nodes || [];
    allConsistent.value = !!status.allConsistent;
    blocks.value = (ledger.blocks || []).slice().reverse();
    ledgerSource.value = ledger.sourceName || ledger.sourceRole || '';
  } catch (err) {
    errorMsg.value = '巡检失败：' + err.message;
  } finally {
    loading.value = false;
  }
}

async function syncNode(role) {
  try {
    const r = await triggerNodeSync(role);
    ElMessage.success(r.message || '已触发同步');
    await loadAll();
  } catch (err) {
    ElMessage.error(err.message);
  }
}

onMounted(loadAll);
</script>
