import { requestJson, uploadForm } from './http.js';

// ===== 节点 =====
export const fetchNodeStatus = () => requestJson('/api/nodes/status');
export const fetchLedger = () => requestJson('/api/nodes/ledger');
export const triggerNodeSync = (role) =>
  requestJson(`/api/nodes/${encodeURIComponent(role)}/sync`, { method: 'POST' });

// ===== 商品 =====
export const fetchProducts = () => requestJson('/api/products');
export const createProduct = (payload) =>
  requestJson('/api/products', { method: 'POST', body: payload });

// ===== 流转 =====
export const submitTraceEvent = (payload) =>
  requestJson('/api/trace/events', { method: 'POST', body: payload });
export const queryTrace = (traceCode) =>
  requestJson(`/api/trace/${encodeURIComponent(traceCode)}`);

// ===== 单证 =====
export const fetchDocuments = () => requestJson('/api/documents');
export const uploadDocument = (file) => {
  const fd = new FormData();
  fd.append('file', file);
  return uploadForm('/api/documents/upload', fd);
};
export const verifyDocument = (file, traceCode = '') => {
  const fd = new FormData();
  fd.append('file', file);
  if (traceCode) fd.append('traceCode', traceCode);
  return uploadForm('/api/documents/verify', fd);
};
export const documentDownloadUrl = (docId) =>
  `/api/documents/${encodeURIComponent(docId)}/download`;
