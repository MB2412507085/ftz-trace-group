const MESSAGE = {
  HELLO: 'HELLO',
  REQUEST_LATEST: 'REQUEST_LATEST',
  LATEST_BLOCK: 'LATEST_BLOCK',
  REQUEST_CHAIN: 'REQUEST_CHAIN',
  FULL_CHAIN: 'FULL_CHAIN',
};

module.exports = {
  MESSAGE,
  hello: (port) => ({ type: MESSAGE.HELLO, data: { port } }),
  requestLatest: () => ({ type: MESSAGE.REQUEST_LATEST }),
  latestBlock: (block) => ({ type: MESSAGE.LATEST_BLOCK, data: block }),
  requestChain: () => ({ type: MESSAGE.REQUEST_CHAIN }),
  fullChain: (blocks) => ({ type: MESSAGE.FULL_CHAIN, data: blocks }),
};
