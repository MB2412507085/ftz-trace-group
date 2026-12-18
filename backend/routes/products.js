const express = require('express');
const path = require('path');
const { readJson, writeJson } = require('../services/jsonStore');
const { getHealthyLedger } = require('../services/nodeClient');

const router = express.Router();
const PRODUCTS_FILE = path.join(__dirname, '..', 'data', 'products.json');

async function usedTraceCodes() {
  const codes = new Set();
  const products = readJson(PRODUCTS_FILE, []);
  for (const p of products) {
    if (p && p.traceCode) codes.add(String(p.traceCode).trim());
  }
  try {
    const ledger = await getHealthyLedger();
    for (const block of ledger.blocks || []) {
      const d = block && block.data;
      if (d && typeof d === 'object' && d.traceCode) codes.add(String(d.traceCode).trim());
    }
  } catch (err) {
    console.log('[products] 读取链上溯源码失败（降级为仅查本地）: ' + err.message);
  }
  return codes;
}

function generateTraceCode(used) {
  const year = new Date().getFullYear();
  let seq = 1;
  while (true) {
    const candidate = 'FTZ-' + year + '-' + String(seq).padStart(4, '0');
    if (!used.has(candidate)) return candidate;
    seq += 1;
  }
}

// 查询商品档案列表（可按 traceCode 筛选）
router.get('/', (req, res) => {
  const products = readJson(PRODUCTS_FILE, []);
  const q = String(req.query.traceCode || '').trim();
  if (q) {
    res.json({ data: products.filter((p) => String(p.traceCode || '').includes(q)) });
    return;
  }
  res.json({ data: products });
});

// 新建商品批次档案
router.post('/', async (req, res) => {
  const body = req.body || {};
  const productCode = String(body.productCode || '').trim();
  const productName = String(body.productName || '').trim();
  if (!productCode || !productName) {
    res.status(400).json({ error: 'productCode 和 productName 为必填项' });
    return;
  }

  const products = readJson(PRODUCTS_FILE, []);
  const used = await usedTraceCodes();
  for (const p of products) if (p && p.traceCode) used.add(String(p.traceCode).trim());

  const manual = String(body.traceCode || '').trim();
  if (manual && used.has(manual)) {
    res.status(400).json({ error: '溯源码 ' + manual + ' 已存在，请更换或留空自动生成' });
    return;
  }
  const traceCode = manual || generateTraceCode(used);

  const product = {
    traceCode,
    productCode,
    productName,
    origin: String(body.origin || '').trim() || '澳大利亚',
    spec: String(body.spec || '').trim() || '标准规格',
    batchNo: String(body.batchNo || '').trim() || ('BATCH-' + Date.now()),
    manufacturer: String(body.manufacturer || '').trim() || '海外生产商',
    createdAt: new Date().toISOString(),
  };

  products.push(product);
  writeJson(PRODUCTS_FILE, products);
  res.status(201).json({ message: '商品批次建档成功', data: product });
});

module.exports = router;
