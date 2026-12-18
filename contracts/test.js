// 区块链核心单元测试：创世区块、挖矿、链校验、篡改检测
const Blockchain = require('./Blockchain');
const Block = require('./Block');

function assert(cond, msg) {
  if (!cond) throw new Error('断言失败: ' + msg);
}

const chain = new Blockchain();

console.log('=== 区块链核心测试 ===');
console.log('创世区块 hash:', chain.getLatestBlock().hash);
console.log('创世区块 index:', chain.getLatestBlock().index);

const b1 = chain.mine({ kind: 'TRACE', code: 'FTZ-2026-0001', stage: 'PRODUCTION' });
console.log('挖出区块 #' + b1.index + ' hash=' + b1.hash + ' nonce=' + b1.nonce);
assert(chain.isHashDifficultyValid(b1.hash), '新区块应满足难度');

const v = chain.validateChain();
console.log('整链校验:', v.valid, '-', v.reason);
assert(v.valid, '整链应校验通过');

// 篡改测试
const tampered = JSON.parse(JSON.stringify(chain.getChain()));
tampered[1].data.code = 'FTZ-2026-9999';
const tv = chain.validateChain(tampered);
console.log('篡改后校验:', tv.valid, '-', tv.reason);
assert(!tv.valid, '被篡改的链应校验失败');

// 追加测试
const b2 = chain.mine({ kind: 'TRACE', code: 'FTZ-2026-0001', stage: 'EXPORT' });
assert(b2.index === 2, '区块高度应为2');
console.log('挖出区块 #' + b2.index + ' hash=' + b2.hash);

console.log('=== 全部测试通过 ===');
