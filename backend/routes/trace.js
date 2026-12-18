const express = require('express');
const path = require('path');
const { ROLES, STAGE_NAMES } = require('../config/roles');
const { readJson } = require('../services/jsonStore');
const { requestNode, getHealthyLedger } = require('../services/nodeClient');
const { signEvent, verifyEventSignature } = require('../services/signer');

const router = express.Router();
const PRODUCTS_FILE = path.join(__dirname, '..', 'data', 'products.json');

// 提交一条流转事件：校验角色权限 → 角色私钥签名 → 路由到对应节点挖矿上链
router.post('/events', async (req, res) => {
  const body = req.body || {};
  const traceCode = String(body.traceCode || '').trim();
  const operatorRole = String(body.operatorRole || '').trim();
  const stage = String(body.stage || '').trim();
  const location = String(body.location || '').trim();
  const remark = String(body.remark || '').trim();
  const docName = String(body.docName || '').trim();
  const docHash = String(body.docHash || '').trim();

  if (!traceCode || !operatorRole || !stage || !location) {
    res.status(400).json({ error: 'traceCode、operatorRole、stage、location 均为必填项' });
    return;
  }

  const role = ROLES[operatorRole];
  if (!role) {
    res.status(400).json({ error: '未知的操作角色: ' + operatorRole });
    return;
  }
  if (!role.stages.includes(stage)) {
    res.status(403).json({ error: '角色 ' + role.name + ' 无权提交环节 ' + stage });
    return;
  }

  const products = readJson(PRODUCTS_FILE, []);
  const product = products.find((p) => p.traceCode === traceCode);
  if (!product) {
    res.status(404).json({ error: '未找到溯源码 ' + traceCode + ' 对应的商品档案，请先完成商品建档' });
    return;
  }

  const rawEvent = {
    eventId: 'EVT-' + Date.now(),
    traceCode,
    productCode: product.productCode,
    productName: product.productName,
    stage,
    stageName: STAGE_NAMES[stage] || stage,
    operatorRole,
    location,
    docName,
    docHash,
    remark,
    occurredAt: Date.now(),
  };

  let signedEvent;
  try {
    signedEvent = signEvent(operatorRole, rawEvent);
  } catch (err) {
    res.status(500).json({ error: '生成数字签名失败: ' + err.message });
    return;
  }

  try {
    const block = await requestNode(role.nodeApi, '/node/mine', {
      method: 'POST',
      body: { data: signedEvent },
    });
    res.status(201).json({
      message: '流转事件（含 Ed25519 数字签名）上链成功',
      nodeApi: role.nodeApi,
      block,
    });
  } catch (err) {
    res.status(502).json({ error: '调用链节点 ' + role.nodeApi + ' 失败: ' + err.message });
  }
});

// 按溯源码聚合查询完整流转时间轴（逐条验证签名）
router.get('/:traceCode', async (req, res) => {
  const traceCode = String(req.params.traceCode || '').trim();
  if (!traceCode) {
    res.status(400).json({ error: 'traceCode 不能为空' });
    return;
  }

  const products = readJson(PRODUCTS_FILE, []);
  const product = products.find((p) => p.traceCode === traceCode) || null;

  let ledger;
  try {
    ledger = await getHealthyLedger();
  } catch (err) {
    res.status(503).json({ error: err.message });
    return;
  }

  const timeline = [];
  for (const block of ledger.blocks || []) {
    const d = block && block.data;
    if (!d || typeof d !== 'object' || d.traceCode !== traceCode) continue;
    const sig = verifyEventSignature(d);
    const role = ROLES[d.operatorRole];
    timeline.push({
      blockIndex: block.index,
      blockHash: block.hash,
      previousHash: block.previousHash,
      blockTime: block.timestamp,
      eventId: d.eventId || ('BLK-' + block.index),
      traceCode: d.traceCode,
      productCode: d.productCode || (product && product.productCode) || '',
      productName: d.productName || (product && product.productName) || '',
      stage: d.stage || '',
      stageName: d.stageName || STAGE_NAMES[d.stage] || d.stage || '',
      operatorRole: d.operatorRole || '',
      operatorName: (role && role.name) || d.operatorRole || '',
      location: d.location || '',
      docName: d.docName || '',
      docHash: d.docHash || '',
      remark: d.remark || '',
      occurredAt: d.occurredAt || block.timestamp,
      hasSignature: sig.hasSignature,
      signatureValid: sig.valid,
      signatureNote: sig.note,
    });
  }

  if (!product && timeline.length === 0) {
    res.status(404).json({ error: '未找到溯源码 ' + traceCode + ' 对应的商品档案或上链记录' });
    return;
  }

  timeline.sort((a, b) => (a.occurredAt - b.occurredAt) || (a.blockIndex - b.blockIndex));

  res.json({
    traceCode,
    product: product || {
      traceCode,
      productCode: timeline[0] && timeline[0].productCode,
      productName: timeline[0] && timeline[0].productName,
    },
    ledgerStatus: {
      sourceRole: ledger.sourceRole,
      sourceName: ledger.sourceName,
      valid: ledger.valid,
      reason: ledger.reason,
      totalBlocks: (ledger.blocks || []).length,
    },
    timeline,
    stats: {
      total: timeline.length,
      withDocument: timeline.filter((t) => Boolean(t.docHash)).length,
      verifiedSignature: timeline.filter((t) => t.signatureValid === true).length,
    },
  });
});

module.exports = router;
