const express = require('express');
const cors = require('cors');
const { ensureKeysInitialized } = require('./services/signer');

const nodesRouter = require('./routes/nodes');
const productsRouter = require('./routes/products');
const traceRouter = require('./routes/trace');
const documentsRouter = require('./routes/documents');

const PORT = Number(process.env.PORT) || 4100;
const app = express();

app.use(cors());
app.use(express.json());

ensureKeysInitialized();

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ftz-trace-backend' });
});

app.use('/api/nodes', nodesRouter);
app.use('/api/products', productsRouter);
app.use('/api/trace', traceRouter);
app.use('/api/documents', documentsRouter);

app.use((err, req, res, next) => {
  if (!err) {
    next();
    return;
  }
  console.log('[error]', err.message);
  if (err.code === 'LIMIT_FILE_SIZE') {
    res.status(400).json({ error: '单证文件大小不能超过 10MB' });
    return;
  }
  res.status(400).json({ error: err.message || '请求处理失败' });
});

app.listen(PORT, () => {
  console.log('业务后端已启动: http://127.0.0.1:' + PORT);
});
