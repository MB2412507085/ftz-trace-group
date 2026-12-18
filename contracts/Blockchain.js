const Block = require('./Block');

class Blockchain {
  constructor({ store } = {}) {
    this.difficulty = 3;
    this.store = store || null;
    this.blocks = [Block.genesis()];

    if (this.store) {
      const saved = this.store.load();
      if (Array.isArray(saved) && saved.length > 0) {
        this.blocks = saved;
      } else {
        this.save();
      }
    }
  }

  save() {
    if (this.store) this.store.save(this.blocks);
  }

  getChain() {
    return this.blocks;
  }

  getLatestBlock() {
    return this.blocks[this.blocks.length - 1];
  }

  isHashDifficultyValid(hash) {
    return typeof hash === 'string' && hash.startsWith('0'.repeat(this.difficulty));
  }

  mine(data) {
    const prev = this.getLatestBlock();
    const index = prev.index + 1;
    const previousHash = prev.hash;
    let timestamp = Date.now();
    let nonce = 0;
    let hash = Block.computeHash({ index, previousHash, timestamp, data, nonce });

    while (!this.isHashDifficultyValid(hash)) {
      nonce += 1;
      timestamp = Date.now();
      hash = Block.computeHash({ index, previousHash, timestamp, data, nonce });
    }

    const block = new Block({ index, previousHash, timestamp, data, nonce, hash });
    this.blocks.push(block);
    this.save();
    return block;
  }

  validateNextBlock(block, prevBlock) {
    if (!block || typeof block !== 'object') return false;
    if (prevBlock.index + 1 !== block.index) return false;
    if (block.previousHash !== prevBlock.hash) return false;
    const expected = Block.computeHash({
      index: block.index,
      previousHash: block.previousHash,
      timestamp: block.timestamp,
      data: block.data,
      nonce: block.nonce,
    });
    if (expected !== block.hash) return false;
    return this.isHashDifficultyValid(block.hash);
  }

  appendBlock(block) {
    const latest = this.getLatestBlock();
    if (!this.validateNextBlock(block, latest)) {
      throw new Error('区块校验失败，拒绝追加');
    }
    this.blocks.push(block);
    this.save();
  }

  validateChain(chain = this.blocks) {
    if (!Array.isArray(chain) || chain.length === 0) {
      return { valid: false, invalidIndex: -1, reason: '区块链为空' };
    }

    const first = chain[0];
    if (JSON.stringify(first) !== JSON.stringify(Block.genesis())) {
      return { valid: false, invalidIndex: 0, reason: '创世区块不一致' };
    }

    for (let i = 1; i < chain.length; i++) {
      const cur = chain[i];
      const prev = chain[i - 1];
      if (!cur || typeof cur !== 'object') {
        return { valid: false, invalidIndex: i, reason: '区块格式错误' };
      }
      if (prev.index + 1 !== cur.index) {
        return { valid: false, invalidIndex: i, reason: '区块高度不连续' };
      }
      if (cur.previousHash !== prev.hash) {
        return { valid: false, invalidIndex: i, reason: '前哈希不匹配' };
      }
      const expected = Block.computeHash({
        index: cur.index,
        previousHash: cur.previousHash,
        timestamp: cur.timestamp,
        data: cur.data,
        nonce: cur.nonce,
      });
      if (expected !== cur.hash) {
        return { valid: false, invalidIndex: i, reason: '区块哈希与内容不匹配（数据可能被篡改）' };
      }
      if (!this.isHashDifficultyValid(cur.hash)) {
        return { valid: false, invalidIndex: i, reason: '不满足工作量证明难度要求' };
      }
    }

    return { valid: true, invalidIndex: -1, reason: '整链校验通过，所有区块完整未被篡改' };
  }

  replaceChain(chain) {
    const result = this.validateChain(chain);
    if (!result.valid) {
      throw new Error('无效区块链: ' + result.reason);
    }
    if (chain.length <= this.blocks.length) {
      return false;
    }
    this.blocks = JSON.parse(JSON.stringify(chain));
    this.save();
    return true;
  }
}

module.exports = Blockchain;
