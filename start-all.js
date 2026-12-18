#!/usr/bin/env node
/**
 * 一键启动小组作业演示环境：
 *   4 个联盟链节点 + 业务后端 + 前端
 * 用法： node start-all.js
 */
const { spawn } = require('child_process');
const path = require('path');

const root = __dirname;
const contractsDir = path.join(root, 'contracts');
const backendDir = path.join(root, 'backend');
const frontendDir = path.join(root, 'frontend');

const nodes = [
  { role: 'manufacturer', p2p: '4101', api: '5101', peers: '' },
  { role: 'logistics', p2p: '4102', api: '5102', peers: '127.0.0.1:4101' },
  { role: 'broker', p2p: '4103', api: '5103', peers: '127.0.0.1:4101,127.0.0.1:4102' },
  { role: 'customs', p2p: '4104', api: '5104', peers: '127.0.0.1:4101,127.0.0.1:4102,127.0.0.1:4103' },
];

const children = [];

function spawnProc(cwd, args, label) {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit' });
  children.push(child);
  child.on('exit', (code) => {
    if (code !== 0) console.log('[' + label + '] 退出，code=' + code);
  });
  return child;
}

console.log('=== 启动 4 个联盟链节点 ===');
for (const n of nodes) {
  const args = [path.join(contractsDir, 'index.js'), '--role', n.role, '--p2p', n.p2p, '--api', n.api];
  if (n.peers) args.push('--peers', n.peers);
  spawnProc(contractsDir, args, 'node:' + n.role);
}

setTimeout(() => {
  console.log('=== 启动业务后端 (4100) ===');
  spawnProc(backendDir, [path.join(backendDir, 'server.js')], 'backend');
}, 1500);

setTimeout(() => {
  console.log('=== 启动前端 (5173) ===');
  const viteBin = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js');
  spawnProc(frontendDir, [viteBin, '--host', '127.0.0.1', '--port', '5173'], 'frontend');
  console.log('');
  console.log('✅ 演示环境启动完成：');
  console.log('   前端页面: http://127.0.0.1:5173');
  console.log('   后端 API: http://127.0.0.1:4100/api/health');
  console.log('   4 个节点: 5101 / 5102 / 5103 / 5104');
  console.log('   按 Ctrl+C 停止全部服务');
}, 2500);

function shutdown() {
  console.log('\n正在停止所有服务...');
  for (const c of children) {
    try {
      spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {}
  }
  setTimeout(() => process.exit(0), 600);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
