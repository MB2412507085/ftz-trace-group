const { ROLES, ROLE_LIST } = require('../config/roles');

async function requestNode(baseUrl, path, options = {}) {
  const url = baseUrl + path;
  const init = {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    signal: AbortSignal.timeout(5000),
  };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);

  const resp = await fetch(url, init);
  const text = await resp.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!resp.ok) {
    throw new Error((data && (data.error || data.message)) || ('节点请求失败 HTTP ' + resp.status));
  }
  return data;
}

// 从在线节点中取一条校验通过的账本（优先 customs → broker → logistics → manufacturer）
async function getHealthyLedger() {
  const order = ['customs', 'broker', 'logistics', 'manufacturer'].map((k) => ROLES[k]);
  let fallback = null;

  for (const role of order) {
    try {
      const [chain, validation] = await Promise.all([
        requestNode(role.nodeApi, '/node/chain'),
        requestNode(role.nodeApi, '/node/validate'),
      ]);

      const result = {
        sourceRole: role.code,
        sourceName: role.name,
        valid: Boolean(validation && validation.valid),
        reason: (validation && validation.reason) || '',
        blocks: chain || [],
      };

      if (result.valid) return result;
      if (!fallback) fallback = result;
    } catch (err) {
      console.log('[nodeClient] 节点 ' + role.code + ' 读取失败: ' + err.message);
    }
  }

  if (fallback) return fallback;
  throw new Error('所有区块链节点均不可用，请确认节点已启动');
}

module.exports = { requestNode, getHealthyLedger, ROLES, ROLE_LIST };
