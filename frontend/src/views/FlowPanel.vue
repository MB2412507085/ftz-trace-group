<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="page-title">跨境流转与存证</h2>
        <p class="page-sub">商品建档 → 环节上链（Ed25519 签名）→ 单证存证</p>
      </div>
      <el-button type="primary" :loading="demoRunning" @click="runDemo">一键演示全流程</el-button>
    </div>

    <el-alert
      v-if="demoResult"
      type="success"
      show-icon
      :closable="false"
      class="mt mb"
      :title="'一键演示完成 · 溯源码 ' + demoResult.traceCode + ' · 已生成 ' + demoResult.blockCount + ' 条链上记录'"
    >
      <el-button size="small" type="primary" link @click="goQuery">查看溯源时间轴 →</el-button>
    </el-alert>

    <el-tabs v-model="activeTab" class="mt">
      <!-- 商品建档 -->
      <el-tab-pane label="商品建档" name="product">
        <el-row :gutter="16">
          <el-col :xs="24" :md="11">
            <el-card shadow="never" style="border-radius: 14px">
              <template #header><span class="card-title">新建商品批次档案</span></template>
              <el-form label-width="86px">
                <el-form-item label="商品编码">
                  <el-input v-model="productForm.productCode" placeholder="如 P-2026-001" />
                </el-form-item>
                <el-form-item label="商品名称">
                  <el-input v-model="productForm.productName" placeholder="如 澳洲进口成人奶粉" />
                </el-form-item>
                <el-form-item label="原产地">
                  <el-input v-model="productForm.origin" placeholder="如 澳大利亚" />
                </el-form-item>
                <el-form-item label="规格">
                  <el-input v-model="productForm.spec" placeholder="如 900g/罐" />
                </el-form-item>
                <el-form-item label="批次号">
                  <el-input v-model="productForm.batchNo" placeholder="留空自动生成" />
                </el-form-item>
                <el-form-item label="溯源码">
                  <el-input v-model="productForm.traceCode" placeholder="留空自动生成 FTZ-年份-序号" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" :loading="productSaving" @click="submitProduct">提交建档</el-button>
                  <el-button @click="resetProduct">重置</el-button>
                </el-form-item>
              </el-form>
            </el-card>
          </el-col>
          <el-col :xs="24" :md="13">
            <el-card shadow="never" style="border-radius: 14px">
              <template #header>
                <div style="display: flex; justify-content: space-between; align-items: center">
                  <span class="card-title">已建档商品</span>
                  <el-button size="small" @click="loadProducts">刷新</el-button>
                </div>
              </template>
              <el-table :data="products" max-height="360">
                <el-table-column prop="traceCode" label="溯源码" min-width="140">
                  <template #default="{ row }"><span class="mono">{{ row.traceCode }}</span></template>
                </el-table-column>
                <el-table-column prop="productName" label="商品名称" min-width="140" />
                <el-table-column prop="origin" label="原产地" width="100" />
              </el-table>
            </el-card>
          </el-col>
        </el-row>
      </el-tab-pane>

      <!-- 流转上链 -->
      <el-tab-pane label="流转上链" name="event">
        <el-card shadow="never" style="border-radius: 14px; max-width: 760px">
          <template #header><span class="card-title">提交流转事件（Ed25519 角色签名）</span></template>
          <el-form label-width="90px">
            <el-form-item label="溯源码">
              <el-input v-model="eventForm.traceCode" placeholder="已建档商品的溯源码，如 FTZ-2026-0001" />
            </el-form-item>
            <el-form-item label="操作角色">
              <el-select v-model="eventForm.operatorRole" style="width: 100%" placeholder="选择业务方" @change="onRoleChange">
                <el-option v-for="r in ROLE_LIST" :key="r.role" :label="r.name + '（' + r.node + '）'" :value="r.role" />
              </el-select>
            </el-form-item>
            <el-form-item label="流转环节">
              <el-select v-model="eventForm.stage" style="width: 100%" placeholder="先选角色，再选该角色有权提交的环节">
                <el-option v-for="s in availableStages" :key="s" :label="STAGE_NAMES[s] || s" :value="s" />
              </el-select>
            </el-form-item>
            <el-form-item label="操作地点">
              <el-input v-model="eventForm.location" placeholder="如 海口综合保税区查验场" />
            </el-form-item>
            <el-form-item label="备注">
              <el-input v-model="eventForm.remark" type="textarea" :rows="2" placeholder="可选" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="eventSaving" @click="submitEvent">签名并上链</el-button>
            </el-form-item>
          </el-form>
          <el-alert v-if="lastBlock" type="success" show-icon :closable="false"
            :title="'上链成功 · 区块 #' + lastBlock.index + ' · ' + lastBlock.hash.slice(0, 24) + '…'" />
        </el-card>
      </el-tab-pane>

      <!-- 单证存证 -->
      <el-tab-pane label="单证存证" name="doc">
        <el-row :gutter="16">
          <el-col :xs="24" :md="11">
            <el-card shadow="never" style="border-radius: 14px">
              <template #header><span class="card-title">电子单证存证（上传 + 指纹上链）</span></template>
              <el-form label-width="82px">
                <el-form-item label="溯源码">
                  <el-input v-model="docForm.traceCode" placeholder="如 FTZ-2026-0001" />
                </el-form-item>
                <el-form-item label="操作角色">
                  <el-select v-model="docForm.operatorRole" style="width: 100%" placeholder="上传单证的业务方" @change="onDocRoleChange">
                    <el-option v-for="r in ROLE_LIST" :key="r.role" :label="r.name" :value="r.role" />
                  </el-select>
                </el-form-item>
                <el-form-item label="流转环节">
                  <el-select v-model="docForm.stage" style="width: 100%" placeholder="先选角色">
                    <el-option v-for="s in docStages" :key="s" :label="STAGE_NAMES[s] || s" :value="s" />
                  </el-select>
                </el-form-item>
                <el-form-item label="地点">
                  <el-input v-model="docForm.location" placeholder="如 海口综合保税区查验场" />
                </el-form-item>
                <el-form-item label="单证文件">
                  <el-upload :auto-upload="false" :limit="1" :on-change="onFileChange" :on-remove="onFileRemove">
                    <el-button>选择文件</el-button>
                  </el-upload>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" :loading="docSaving" :disabled="!selectedFile" @click="submitDocument">存证上链</el-button>
                  <el-button :loading="docSaving" :disabled="!selectedFile" @click="verifySelected">验真比对</el-button>
                </el-form-item>
              </el-form>
              <el-alert v-if="verifyResult" class="mt" :type="verifyResult.verified ? 'success' : 'error'" show-icon :closable="false"
                :title="verifyResult.message" />
            </el-card>
          </el-col>
          <el-col :xs="24" :md="13">
            <el-card shadow="never" style="border-radius: 14px">
              <template #header>
                <div style="display: flex; justify-content: space-between; align-items: center">
                  <span class="card-title">已上传单证</span>
                  <el-button size="small" @click="loadDocuments">刷新</el-button>
                </div>
              </template>
              <el-table :data="documents" max-height="360">
                <el-table-column prop="docName" label="单证名称" min-width="140" />
                <el-table-column label="SHA-256" min-width="150">
                  <template #default="{ row }"><span class="mono">{{ row.docHash.slice(0, 20) }}…</span></template>
                </el-table-column>
                <el-table-column label="下载" width="70">
                  <template #default="{ row }">
                    <a :href="downloadUrl(row.docId)" target="_blank">下载</a>
                  </template>
                </el-table-column>
              </el-table>
            </el-card>
          </el-col>
        </el-row>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { ROLE_LIST, STAGE_NAMES } from '../config/roles.js';
import {
  createProduct, fetchProducts, submitTraceEvent,
  fetchDocuments, uploadDocument, verifyDocument, documentDownloadUrl,
} from '../api/index.js';

const router = useRouter();
const activeTab = ref('product');

// ===== 商品建档 =====
const productForm = reactive({
  productCode: '', productName: '', origin: '', spec: '', batchNo: '', traceCode: '',
});
const products = ref([]);
const productSaving = ref(false);

function resetProduct() {
  Object.assign(productForm, { productCode: '', productName: '', origin: '', spec: '', batchNo: '', traceCode: '' });
}

async function loadProducts() {
  try {
    const r = await fetchProducts();
    products.value = r.data || [];
  } catch { products.value = []; }
}

async function submitProduct() {
  if (!productForm.productCode.trim() || !productForm.productName.trim()) {
    ElMessage.warning('商品编码和商品名称为必填项');
    return;
  }
  productSaving.value = true;
  try {
    const r = await createProduct({ ...productForm });
    ElMessage.success('建档成功，溯源码：' + r.data.traceCode);
    resetProduct();
    await loadProducts();
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    productSaving.value = false;
  }
}

// ===== 流转上链 =====
const eventForm = reactive({
  traceCode: '', operatorRole: '', stage: '', location: '', remark: '',
});
const eventSaving = ref(false);
const lastBlock = ref(null);

const availableStages = computed(() => {
  const r = ROLE_LIST.find((x) => x.role === eventForm.operatorRole);
  return r ? r.stages : [];
});

function onRoleChange() {
  eventForm.stage = '';
  const r = ROLE_LIST.find((x) => x.role === eventForm.operatorRole);
  if (r) eventForm.location = r.defaultLocation;
}

async function submitEvent() {
  if (!eventForm.traceCode.trim() || !eventForm.operatorRole || !eventForm.stage || !eventForm.location.trim()) {
    ElMessage.warning('溯源码、操作角色、流转环节、操作地点均为必填项');
    return;
  }
  eventSaving.value = true;
  try {
    const r = await submitTraceEvent({ ...eventForm });
    lastBlock.value = r.block || null;
    ElMessage.success('流转事件已上链');
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    eventSaving.value = false;
  }
}

// ===== 单证存证 =====
const docForm = reactive({
  traceCode: '', operatorRole: '', stage: '', location: '',
});
const docStages = computed(() => {
  const r = ROLE_LIST.find((x) => x.role === docForm.operatorRole);
  return r ? r.stages : [];
});
function onDocRoleChange() {
  docForm.stage = '';
  const r = ROLE_LIST.find((x) => x.role === docForm.operatorRole);
  if (r) docForm.location = r.defaultLocation;
}

const selectedFile = ref(null);
const documents = ref([]);
const docSaving = ref(false);
const verifyResult = ref(null);

function onFileChange(file) {
  selectedFile.value = file.raw || null;
}
function onFileRemove() {
  selectedFile.value = null;
}
function downloadUrl(docId) {
  return documentDownloadUrl(docId);
}

async function loadDocuments() {
  try {
    const r = await fetchDocuments();
    documents.value = r.data || [];
  } catch { documents.value = []; }
}

// 上传单证 → 拿到 SHA-256 指纹 → 自动提交一条带指纹的签名流转事件上链
async function submitDocument() {
  if (!selectedFile.value) return;
  if (!docForm.traceCode.trim() || !docForm.operatorRole || !docForm.stage || !docForm.location.trim()) {
    ElMessage.warning('单证存证需要：溯源码、操作角色、流转环节、地点');
    return;
  }
  docSaving.value = true;
  try {
    const up = await uploadDocument(selectedFile.value);
    const doc = up.data;
    await submitTraceEvent({
      traceCode: docForm.traceCode.trim(),
      operatorRole: docForm.operatorRole,
      stage: docForm.stage,
      location: docForm.location.trim(),
      remark: '单证存证上链',
      docName: doc.docName,
      docHash: doc.docHash,
    });
    ElMessage.success('单证存证上链成功，SHA-256：' + doc.docHash.slice(0, 20) + '…');
    selectedFile.value = null;
    await loadDocuments();
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    docSaving.value = false;
  }
}

async function verifySelected() {
  if (!selectedFile.value) return;
  docSaving.value = true;
  try {
    verifyResult.value = await verifyDocument(selectedFile.value, '');
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    docSaving.value = false;
  }
}

// ===== 一键演示全流程 =====
const demoRunning = ref(false);
const demoResult = ref(null);

async function runDemo() {
  demoRunning.value = true;
  demoResult.value = null;
  try {
    const tag = Date.now().toString().slice(-6);
    const created = await createProduct({
      productCode: 'DEMO-' + tag,
      productName: '澳洲进口成人奶粉（演示）',
      origin: '澳大利亚',
      spec: '900g/罐',
      batchNo: 'BATCH-' + tag,
    });
    const traceCode = created.data.traceCode;

    const steps = [
      { operatorRole: 'manufacturer', stage: 'production', location: '澳大利亚墨尔本工厂', remark: '生产完成' },
      { operatorRole: 'manufacturer', stage: 'quality_check', location: '澳大利亚墨尔本工厂', remark: '质检合格' },
      { operatorRole: 'logistics', stage: 'export_transport', location: '墨尔本港', remark: '已装船出运' },
      { operatorRole: 'broker', stage: 'customs_declaration', location: '海口综合保税区报关大厅', remark: '报关申报' },
      { operatorRole: 'customs', stage: 'customs_release', location: '海口综合保税区查验场', remark: '查验放行' },
    ];

    let blockCount = 0;
    for (const s of steps) {
      await submitTraceEvent({ traceCode, ...s });
      blockCount += 1;
    }

    demoResult.value = { traceCode, blockCount };
    eventForm.traceCode = traceCode;
    ElMessage.success('一键演示完成，溯源码：' + traceCode);
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    demoRunning.value = false;
  }
}

function goQuery() {
  if (demoResult.value) {
    router.push({ path: '/query', query: { code: demoResult.value.traceCode } });
  }
}

onMounted(() => {
  loadProducts();
  loadDocuments();
});
</script>
