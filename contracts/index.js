#!/usr/bin/env node
const path = require('path');
const Blockchain = require('./Blockchain');
const LedgerStore = require('./LedgerStore');
const P2PNode = require('./P2PNode');
const { createNodeServer } = require('./NodeHTTPServer');

const DEFAULT_P2P = 4101;
const DEFAULT_API = 5101;

function parseArgs(argv) {
  const opts = { role: 'manufacturer', p2p: null, api: null, peers: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--role' && next) {
      opts.role = next;
      i++;
    } else if (arg === '--p2p' && next) {
      opts.p2p = Number(next);
      i++;
    } else if (arg === '--api' && next) {
      opts.api = Number(next);
      i++;
    } else if (arg === '--peers' && next) {
      opts.peers = next.split(',').map((s) => s.trim()).filter(Boolean);
      i++;
    }
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const p2pPort = opts.p2p || DEFAULT_P2P;
const apiPort = opts.api || DEFAULT_API;
const dataFile = path.join(__dirname, 'data', 'ledger-' + p2pPort + '.json');

const store = new LedgerStore(dataFile);
const blockchain = new Blockchain({ store });
const p2pNode = new P2PNode(blockchain);

p2pNode.startServer(p2pPort);
createNodeServer({ role: opts.role, apiPort, p2pNode, blockchain });

if (opts.peers.length > 0) {
  setTimeout(() => {
    for (const peer of opts.peers) {
      const [host, port] = peer.split(':');
      if (host && port) p2pNode.connectToPeer(host, Number(port));
    }
  }, 800);
}

console.log('[node] role=' + opts.role + ' p2p=' + p2pPort + ' api=' + apiPort);
