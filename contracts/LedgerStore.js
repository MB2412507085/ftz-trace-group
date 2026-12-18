const fs = require('fs');
const path = require('path');

class LedgerStore {
  constructor(filePath) {
    this.filePath = filePath;
  }

  load() {
    try {
      if (!fs.existsSync(this.filePath)) return null;
      const text = fs.readFileSync(this.filePath, 'utf8');
      if (!text.trim()) return null;
      return JSON.parse(text);
    } catch (err) {
      console.log('[store] 读取账本失败:', err.message);
      return null;
    }
  }

  save(blocks) {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(blocks, null, 2), 'utf8');
  }
}

module.exports = LedgerStore;
