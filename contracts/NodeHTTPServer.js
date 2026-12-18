const express = require('express');
const cors = require('cors');

function createNodeServer({ role, apiPort, p2pNode, blockchain }) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/node/info', (req, res) => {
    const validation = blockchain.validateChain();
    res.json({
      role,
      apiPort,
      p2pPort: p2pNode.serverPort,
      height: blockchain.getChain().length - 1,
      blockCount: blockchain.getChain().length,
      latestHash: blockchain.getLatestBlock().hash,
      valid: validation.valid,
      peerCount: p2pNode.peers.length,
    });
  });

  app.get('/node/chain', (req, res) => {
    res.json(blockchain.getChain());
  });

  app.get('/node/validate', (req, res) => {
    res.json(blockchain.validateChain());
  });

  app.post('/node/mine', (req, res) => {
    const { data } = req.body || {};
    if (data === undefined || data === null || data === '') {
      res.status(400).json({ error: '缺少 data 参数' });
      return;
    }
    try {
      const block = blockchain.mine(data);
      p2pNode.broadcastLatest();
      console.log('[mine] 新区块 #' + block.index + ' hash=' + block.hash);
      res.json(block);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/node/peers', (req, res) => {
    res.json(p2pNode.getPeerAddresses());
  });

  app.post('/node/peers', (req, res) => {
    const { host, port } = req.body || {};
    try {
      p2pNode.connectToPeer(host, Number(port));
      res.json({ message: '正在连接 ' + host + ':' + port });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/node/sync', (req, res) => {
    const sent = p2pNode.syncFromPeers();
    if (!sent) {
      res.status(400).json({ error: '当前没有已连接的邻居节点' });
      return;
    }
    res.json({ message: '已向邻居节点发送同步请求' });
  });

  app.listen(apiPort, () => {
    console.log('[http] 节点 API 已启动: http://127.0.0.1:' + apiPort);
  });
}

module.exports = { createNodeServer };
