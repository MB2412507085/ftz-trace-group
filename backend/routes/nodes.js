const express = require('express');
const { ROLES, ROLE_LIST } = require('../config/roles');
const { requestNode, getHealthyLedger } = require('../services/nodeClient');

const router = express.Router();

// 巡检 4 个联盟链节点：在线状态、块高、校验结果、账本一致性
router.get('/status', async (req, res) => {
  const nodes = await Promise.all(
    ROLE_LIST.map(async (role) => {
      try {
        const [info, validation] = await Promise.all([
          requestNode(role.nodeApi, '/node/info'),
          requestNode(role.nodeApi, '/node/validate'),
        ]);
        return {
          role: role.code,
          name: role.name,
          nodeApi: role.nodeApi,
          online: true,
          ...info,
          valid: Boolean(validation && validation.valid),
          invalidIndex: validation && validation.invalidIndex,
          reason: (validation && validation.reason) || '',
        };
      } catch (err) {
        return {
          role: role.code,
          name: role.name,
          nodeApi: role.nodeApi,
          online: false,
          valid: false,
          reason: '节点离线，无法校验',
          error: err.message,
        };
      }
    })
  );

  const online = nodes.filter((n) => n.online);
  const hashes = new Set(online.map((n) => n.latestHash));
  const allConsistent = online.length > 0 && hashes.size === 1 && online.every((n) => n.valid);

  res.json({ allConsistent, nodes });
});

// 触发指定角色节点向邻居同步
router.post('/:role/sync', async (req, res) => {
  const roleCode = (req.params.role || '').trim();
  const role = ROLES[roleCode];
  if (!role) {
    res.status(400).json({ error: '未知节点角色: ' + roleCode });
    return;
  }
  try {
    const result = await requestNode(role.nodeApi, '/node/sync', { method: 'POST' });
    res.json({ message: (result && result.message) || '已触发同步请求', role: role.code, name: role.name });
  } catch (err) {
    res.status(502).json({ error: '触发节点 ' + role.name + ' 同步失败: ' + err.message });
  }
});

// 从健康节点读取完整区块链账本
router.get('/ledger', async (req, res) => {
  try {
    const ledger = await getHealthyLedger();
    res.json({
      sourceRole: ledger.sourceRole,
      sourceName: ledger.sourceName,
      valid: ledger.valid,
      reason: ledger.reason,
      blocks: ledger.blocks,
    });
  } catch (err) {
    res.status(503).json({ error: err.message });
  }
});

module.exports = router;
