const crypto = require('crypto');

// 递归排序对象的 key，保证不同节点对同一数据的 JSON 序列化结果一致（canonical JSON）
function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const sorted = {};
    for (const key of Object.keys(value).sort()) {
      sorted[key] = canonicalize(value[key]);
    }
    return sorted;
  }
  return value;
}

const GENESIS_FIELDS = {
  index: 0,
  previousHash: '0'.repeat(64),
  timestamp: 1767225600000, // 2026-01-01 00:00:00 UTC
  data: {
    kind: 'GENESIS',
    chain: 'FTZ-CROSS-BORDER-TRACE',
    note: '自贸港跨境商品溯源与存证链 · 创世区块',
  },
  nonce: 0,
};

class Block {
  constructor({ index, previousHash, timestamp, data, nonce, hash }) {
    this.index = index;
    this.previousHash = previousHash;
    this.timestamp = timestamp;
    this.data = data;
    this.nonce = nonce;
    this.hash = hash || Block.computeHash({ index, previousHash, timestamp, data, nonce });
  }

  static computeHash({ index, previousHash, timestamp, data, nonce }) {
    const payload = JSON.stringify(canonicalize({ index, previousHash, timestamp, data, nonce }));
    return crypto.createHash('sha256').update(payload).digest('hex');
  }

  static genesis() {
    return new Block({
      ...GENESIS_FIELDS,
      hash: Block.computeHash(GENESIS_FIELDS),
    });
  }
}

Block.canonicalize = canonicalize;

module.exports = Block;
