const net = require('net');
const protocol = require('./MessageProtocol');

class P2PNode {
  constructor(blockchain) {
    this.blockchain = blockchain;
    this.peers = [];
    this.serverPort = null;
    this.server = null;
  }

  startServer(port) {
    this.serverPort = port;
    this.server = net.createServer((socket) => this.addConnection(socket));
    this.server.listen(port, () => {
      console.log('[p2p] listening on ' + port);
    });
  }

  connectToPeer(host, port) {
    if (!host || !Number.isInteger(Number(port)) || Number(port) <= 0) {
      throw new Error('无效的节点地址或端口');
    }
    const existed = this.peers.find(
      (p) => p.peerMeta && p.peerMeta.host === host && Number(p.peerMeta.port) === Number(port)
    );
    if (existed) return;

    const socket = net.connect(Number(port), host, () => {
      socket.peerMeta = { host, port: Number(port) };
      this.addConnection(socket);
    });
    socket.on('error', (err) => {
      console.log('[p2p] 连接 ' + host + ':' + port + ' 失败: ' + err.message);
    });
  }

  addConnection(socket) {
    if (!socket.peerMeta) {
      socket.peerMeta = { host: socket.remoteAddress, port: socket.remotePort };
    }
    this.peers.push(socket);

    let buffer = '';
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          this.handleMessage(socket, JSON.parse(line));
        } catch (err) {
          console.log('[p2p] 消息解析失败: ' + err.message);
        }
      }
    });

    socket.on('close', () => {
      this.peers = this.peers.filter((p) => p !== socket);
    });
    socket.on('error', (err) => {
      console.log('[p2p] 连接异常: ' + err.message);
      this.peers = this.peers.filter((p) => p !== socket);
    });

    this.send(socket, protocol.hello(this.serverPort || 0));
    this.send(socket, protocol.requestLatest());
  }

  send(socket, message) {
    if (!socket || socket.destroyed || !socket.writable) return;
    socket.write(JSON.stringify(message) + '\n');
  }

  broadcast(message) {
    for (const peer of this.peers) this.send(peer, message);
  }

  broadcastLatest() {
    this.broadcast(protocol.latestBlock(this.blockchain.getLatestBlock()));
  }

  handleMessage(socket, msg) {
    const { type, data } = msg || {};
    switch (type) {
      case 'HELLO':
        if (data && data.port) socket.peerMeta.port = data.port;
        break;
      case 'REQUEST_LATEST':
        this.send(socket, protocol.latestBlock(this.blockchain.getLatestBlock()));
        break;
      case 'LATEST_BLOCK':
        this.handleLatestBlock(socket, data);
        break;
      case 'REQUEST_CHAIN':
        this.send(socket, protocol.fullChain(this.blockchain.getChain()));
        break;
      case 'FULL_CHAIN':
        this.handleChain(data);
        break;
      default:
        break;
    }
  }

  handleLatestBlock(socket, incoming) {
    if (!incoming) return;
    const latest = this.blockchain.getLatestBlock();
    if (incoming.hash === latest.hash) return;

    const localOk = this.blockchain.validateChain().valid;
    if (!localOk) {
      this.send(socket, protocol.requestChain());
      return;
    }

    if (incoming.index === latest.index + 1 && incoming.previousHash === latest.hash) {
      if (this.blockchain.validateNextBlock(incoming, latest)) {
        try {
          this.blockchain.appendBlock(incoming);
          console.log('[p2p] 已同步新区块 #' + incoming.index);
        } catch (err) {
          console.log('[p2p] 追加区块失败: ' + err.message);
        }
      } else {
        this.send(socket, protocol.requestChain());
      }
      return;
    }

    if (incoming.index >= latest.index) {
      this.send(socket, protocol.requestChain());
    }
  }

  handleChain(chain) {
    try {
      const replaced = this.blockchain.replaceChain(chain);
      if (replaced) {
        console.log('[p2p] 已同步整链，高度=' + (this.blockchain.getChain().length - 1));
      } else {
        console.log('[p2p] 收到的链不比本地更长，保持本地链');
      }
    } catch (err) {
      console.log('[p2p] 拒绝无效链: ' + err.message);
    }
  }

  syncFromPeers() {
    if (this.peers.length === 0) return false;
    if (!this.blockchain.validateChain().valid) {
      this.broadcast(protocol.requestChain());
    } else {
      this.broadcast(protocol.requestLatest());
    }
    return true;
  }

  getPeerAddresses() {
    return this.peers.map((p) => {
      const host = (p.peerMeta && p.peerMeta.host) || p.remoteAddress;
      const port = (p.peerMeta && p.peerMeta.port) || p.remotePort;
      return host + ':' + port;
    });
  }
}

module.exports = P2PNode;
