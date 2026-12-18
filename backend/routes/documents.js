const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { readJson, writeJson } = require('../services/jsonStore');
const { sha256 } = require('../services/signer');
const { getHealthyLedger } = require('../services/nodeClient');

const router = express.Router();
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const DOCS_FILE = path.join(__dirname, '..', 'data', 'documents.json');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function safeFileName(name) {
  return String(name || 'unnamed').replace(/[<>:"/\\|?*]/g, '_');
}

// 查询已存证电子单证列表
router.get('/', (req, res) => {
  res.json({ data: readJson(DOCS_FILE, []) });
});

// 上传电子单证原件：保存原件 + 计算 SHA-256 指纹
router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file || !req.file.buffer || req.file.size === 0) {
    res.status(400).json({ error: '请通过表单字段 file 上传非空的单证文件' });
    return;
  }

  const hash = sha256(req.file.buffer);
  const originalName = req.file.originalname || 'document.bin';
  const storedName = Date.now() + '-' + safeFileName(originalName);

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, storedName), req.file.buffer);

  const docs = readJson(DOCS_FILE, []);
  const doc = {
    docId: 'DOC-' + Date.now(),
    docName: originalName,
    docHash: hash,
    size: req.file.size,
    mimeType: req.file.mimetype || 'application/octet-stream',
    storedName,
    uploadedAt: new Date().toISOString(),
  };
  docs.push(doc);
  writeJson(DOCS_FILE, docs);

  res.status(201).json({ message: '单证上传成功，已生成 SHA-256 存证指纹', data: doc });
});

// 下载原单证
router.get('/:docId/download', (req, res) => {
  const docId = String(req.params.docId || '').trim();
  const docs = readJson(DOCS_FILE, []);
  const doc = docs.find((d) => d.docId === docId);
  if (!doc) {
    res.status(404).json({ error: '未找到单证 ' + docId });
    return;
  }
  const fullPath = path.resolve(UPLOAD_DIR, path.basename(doc.storedName || ''));
  if (!fullPath.startsWith(path.resolve(UPLOAD_DIR) + path.sep) || !fs.existsSync(fullPath)) {
    res.status(404).json({ error: '单证原件不存在' });
    return;
  }
  res.download(fullPath, doc.docName);
});

// 上传文件验真：重算 SHA-256，与链上存证指纹比对
router.post('/verify', upload.single('file'), async (req, res) => {
  if (!req.file || !req.file.buffer || req.file.size === 0) {
    res.status(400).json({ error: '请通过表单字段 file 上传待验真的文件' });
    return;
  }

  const traceCode = String((req.body && req.body.traceCode) || '').trim();
  const uploadedHash = sha256(req.file.buffer);

  let ledger;
  try {
    ledger = await getHealthyLedger();
  } catch (err) {
    res.status(503).json({ error: err.message });
    return;
  }

  const records = [];
  for (const block of ledger.blocks || []) {
    const d = block && block.data;
    if (!d || typeof d !== 'object' || !d.docHash) continue;
    records.push({
      blockIndex: block.index,
      blockHash: block.hash,
      traceCode: d.traceCode || '',
      stage: d.stage || '',
      stageName: d.stageName || d.stage || '',
      operatorRole: d.operatorRole || '',
      docName: d.docName || '',
      docHash: d.docHash,
    });
  }

  const candidates = traceCode ? records.filter((r) => r.traceCode === traceCode) : records;
  const matched = candidates.filter((r) => r.docHash === uploadedHash);

  if (matched.length > 0) {
    res.json({
      verified: ledger.valid,
      status: ledger.valid ? 'MATCH' : 'CHAIN_INVALID',
      message: ledger.valid ? '文件指纹与链上存证一致，文件真实未被篡改' : '文件匹配但底层链校验异常',
      uploadedHash,
      fileName: req.file.originalname,
      matched,
    });
    return;
  }

  res.json({
    verified: false,
    status: 'NOT_FOUND',
    message: traceCode ? '该溯源码下未找到与文件指纹匹配的存证记录（文件可能被篡改或未存证）' : '区块链中未找到该文件指纹的存证记录',
    uploadedHash,
    fileName: req.file.originalname,
    matched: [],
  });
});

module.exports = router;
