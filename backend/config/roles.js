// 四个业务方（联盟链节点）配置
const ROLES = {
  manufacturer: {
    code: 'manufacturer',
    name: '生产商',
    shortName: '生产商',
    nodeApi: 'http://127.0.0.1:5101',
    p2pPort: 4101,
    apiPort: 5101,
    stages: ['production', 'quality_check', 'factory_departure'],
  },
  logistics: {
    code: 'logistics',
    name: '物流商',
    shortName: '物流商',
    nodeApi: 'http://127.0.0.1:5102',
    p2pPort: 4102,
    apiPort: 5102,
    stages: ['export_transport', 'arrival_warehouse', 'cold_chain_check'],
  },
  broker: {
    code: 'broker',
    name: '报关行',
    shortName: '报关行',
    nodeApi: 'http://127.0.0.1:5103',
    p2pPort: 4103,
    apiPort: 5103,
    stages: ['customs_declaration', 'document_review'],
  },
  customs: {
    code: 'customs',
    name: '海关',
    shortName: '海关',
    nodeApi: 'http://127.0.0.1:5104',
    p2pPort: 4104,
    apiPort: 5104,
    stages: ['customs_inspection', 'customs_release'],
  },
};

// 流转环节的英文标识 -> 中文展示名
const STAGE_NAMES = {
  production: '生产制造',
  quality_check: '出厂质检',
  factory_departure: '出厂发运',
  export_transport: '出口运输',
  arrival_warehouse: '到港入库',
  cold_chain_check: '冷链温控检查',
  customs_declaration: '报关申报',
  document_review: '单证审核',
  customs_inspection: '海关查验',
  customs_release: '海关放行',
};

const ROLE_LIST = Object.values(ROLES);

module.exports = { ROLES, STAGE_NAMES, ROLE_LIST };
