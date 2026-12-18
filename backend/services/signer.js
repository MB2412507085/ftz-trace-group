const crypto = require('crypto');
const path = require('path');
const { readJson, writeJson } = require('./jsonStore');
const { ROLES } = require('../config/roles');

const KEY_FILE = path.join(__dirname, '..', 'data', 'keys.json');

// 初始化 4 个业务方的 Ed25519 密钥对
function ensureKeysInitialized() {
  let keys = readJson(KEY_FILE, null);
  if (!keys || typeof keys !== 'object') keys = {};
  let changed = false;

  for (const role of Object.keys(ROLES)) {
    if (!keys[role] || !keys[role].publicKey || !keys[role].privateKey) {
      const pair = crypto.generateKeyPairSync('ed25519', {
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      });
      keys[role] = { publicKey: pair.publicKey, privateKey: pair.privateKey };
      changed = true;
    }
  }

  if (changed) writeJson(KEY_FILE, keys);
  return keys;
}

// 需要签名的字段（固定顺序）
const SIGN_FIELDS = [
  'eventId', 'traceCode', 'productCode', 'productName', 'stage', 'stageName',
  'operatorRole', 'location', 'docName', 'docHash', 'remark', 'occurredAt',
];

function buildSignPayload(event) {
  const normalized = {};
  for (const f of SIGN_FIELDS) normalized[f] = event[f] === undefined ? '' : event[f];
  return JSON.stringify(normalized);
}

function signEvent(role, event) {
  const keys = ensureKeysInitialized();
  const key = keys[role];
  if (!key) throw new Error('未知角色，无法签名: ' + role);
  const payload = buildSignPayload(event);
  const signature = crypto.sign(null, Buffer.from(payload, 'utf8'), key.privateKey).toString('base64');
  return { ...event, publicKey: key.publicKey, signature };
}

function verifyEventSignature(event) {
  if (!event || typeof event !== 'object') {
    return { hasSignature: false, valid: null, note: '非结构化数据' };
  }
  const hasSignature = Boolean(event.signature || event.publicKey);
  if (!hasSignature) {
    return { hasSignature: false, valid: null, note: '无签名数据' };
  }
  if (!event.signature || !event.publicKey) {
    return { hasSignature: true, valid: false, note: '签名信息不完整' };
  }
  const keys = readJson(KEY_FILE, null);
  const key = keys && keys[event.operatorRole];
  if (!key || key.publicKey !== event.publicKey) {
    return { hasSignature: true, valid: false, note: '公钥与已注册角色不匹配' };
  }
  try {
    const payload = buildSignPayload(event);
    const ok = crypto.verify(
      null,
      Buffer.from(payload, 'utf8'),
      key.publicKey,
      Buffer.from(event.signature, 'base64')
    );
    return { hasSignature: true, valid: ok, note: ok ? 'Ed25519 签名验证通过' : 'Ed25519 签名验证失败' };
  } catch (err) {
    return { hasSignature: true, valid: false, note: '签名校验异常: ' + err.message };
  }
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

module.exports = {
  ensureKeysInitialized,
  signEvent,
  verifyEventSignature,
  sha256,
  SIGN_FIELDS,
};
