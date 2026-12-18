export const ROLE_LIST = [
  {
    role: 'manufacturer',
    name: '生产商',
    node: '节点 1 · API 5101 / P2P 4101',
    defaultLocation: '澳大利亚墨尔本工厂',
    stages: ['production', 'quality_check', 'factory_departure'],
  },
  {
    role: 'logistics',
    name: '物流商',
    node: '节点 2 · API 5102 / P2P 4102',
    defaultLocation: '海口港保税物流园',
    stages: ['export_transport', 'arrival_warehouse', 'cold_chain_check'],
  },
  {
    role: 'broker',
    name: '报关行',
    node: '节点 3 · API 5103 / P2P 4103',
    defaultLocation: '海口综合保税区报关大厅',
    stages: ['customs_declaration', 'document_review'],
  },
  {
    role: 'customs',
    name: '海关',
    node: '节点 4 · API 5104 / P2P 4104',
    defaultLocation: '海口综合保税区查验场',
    stages: ['customs_inspection', 'customs_release'],
  },
];

export const STAGE_NAMES = {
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

export function roleByName(name) {
  return ROLE_LIST.find((r) => r.role === name) || null;
}

export function stagesForRole(role) {
  const r = roleByName(role);
  return r ? r.stages : [];
}
