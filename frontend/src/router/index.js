import { createRouter, createWebHistory } from 'vue-router';
import NodeMonitor from '../views/NodeMonitor.vue';
import FlowPanel from '../views/FlowPanel.vue';
import TraceQuery from '../views/TraceQuery.vue';

const routes = [
  { path: '/', redirect: '/monitor' },
  { path: '/monitor', name: 'monitor', component: NodeMonitor, meta: { title: '联盟链节点监控' } },
  { path: '/flow', name: 'flow', component: FlowPanel, meta: { title: '跨境流转与存证' } },
  { path: '/query', name: 'query', component: TraceQuery, meta: { title: '溯源查询与验真' } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
