# 基于区块链的自贸港跨境商品溯源与存证系统

> 区块链技术与设计 · 期末小组作业（原创实现）

## 一、项目简介

面向自贸港跨境商品（如进口奶粉）的全链路溯源与存证系统。由 **4 个业务方组成的联盟链** 记录商品从生产到放行的每一个流转环节，每条记录都带 **Ed25519 数字签名**，电子单证以 **SHA-256 指纹** 上链存证，实现「全程可追溯、不可篡改、可验真」。

## 二、业务设计（4 个业务方 · 自主设计）

| 节点 | 业务方 | 职责 / 可提交环节 |
|---|---|---|
| Node 1 | 生产商 | 生产制造、出厂质检、出厂发运 |
| Node 2 | 物流商 | 出口运输、到港入库、冷链温控检查 |
| Node 3 | 报关行 | 报关申报、单证审核 |
| Node 4 | 海关 | 海关查验、海关放行 |

业务流程：**商品建档 → 生产商生产/质检 → 物流商运输 → 报关行报关 → 海关查验放行 → 溯源查询验真**

## 三、技术架构

| 层 | 技术 | 说明 |
|---|---|---|
| `contracts/` 区块链端 | Node.js 自研联盟链 | PoW 工作量证明 + P2P 网络（NDJSON 协议）+ canonical JSON 哈希 |
| `backend/` 业务后端 | Node.js + Express | REST API + Ed25519 签名 + SHA-256 单证存证 |
| `frontend/` 前端 | Vue 3 + Vite + Element Plus | 节点监控 / 流转存证 / 溯源查询 |
| `wendang/` 文档 | 报告 | 实验报告、AI 协同报告等 |

### 端口规划

| 服务 | 端口 |
|---|---|
| 生产商节点 API / P2P | 5101 / 4101 |
| 物流商节点 API / P2P | 5102 / 4102 |
| 报关行节点 API / P2P | 5103 / 4103 |
| 海关节点 API / P2P | 5104 / 4104 |
| 业务后端 | 4100 |
| 前端 | 5173 |

## 四、目录结构

```
group-project/
├── backend/          # 业务后端（Express）
│   ├── config/       # 业务方与环节配置
│   ├── routes/       # nodes / products / trace / documents
│   ├── services/     # 节点客户端、Ed25519 签名、JSON 存储
│   └── server.js
├── contracts/        # 区块链端（自研联盟链）
│   ├── Block.js      # 区块数据结构 + canonical JSON 哈希
│   ├── Blockchain.js # 链管理 + PoW 挖矿 + 校验
│   ├── P2PNode.js    # P2P 网络 + 同步
│   ├── NodeHTTPServer.js # 节点 HTTP API
│   ├── MessageProtocol.js
│   ├── LedgerStore.js
│   ├── index.js      # 节点启动入口
│   └── test.js       # 核心测试
├── frontend/         # 前端（Vue 3 + Element Plus）
│   └── src/{views,components,api,config,router}
├── wendang/          # 报告文档
├── start-all.js      # 一键启动全部服务
├── start-demo.cmd    # Windows 双击启动
└── README.md
```

## 五、快速开始

### 1. 安装依赖

分别在 `contracts`、`backend`、`frontend` 三个目录执行：

```bash
npm install
```

### 2. 一键启动（推荐演示用）

```bash
node start-all.js
```

或 Windows 直接双击 `start-demo.cmd`。

启动完成后浏览器打开 **http://127.0.0.1:5173**

### 3. 演示脚本

1. **节点监控**（默认页）：看到 4 个节点在线、账本一致、区块链浏览器
2. **跨境流转与存证** → 点 **「一键演示全流程」**：自动完成 商品建档 → 5 条流转上链
3. 点提示里的 **「查看溯源时间轴 →」**：看到完整时间轴，**每条记录显示「签名有效」**
4. **单证存证**：选一个文件 → 存证上链（SHA-256 指纹）→ 再验真 → 显示「文件指纹与链上存证一致」

### 4. 手动分步启动（可选）

```bash
# 区块链端（4 个节点，各开一个终端）
cd contracts
npm run node:manufacturer
npm run node:logistics
npm run node:broker
npm run node:customs

# 业务后端
cd backend
npm start

# 前端
cd frontend
npm run dev
```

## 六、后端 API 一览

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 健康检查 |
| GET | `/api/nodes/status` | 节点状态巡检 |
| POST | `/api/nodes/:role/sync` | 触发节点同步 |
| GET | `/api/nodes/ledger` | 获取区块链账本 |
| GET/POST | `/api/products` | 商品列表 / 建档 |
| POST | `/api/trace/events` | 流转事件上链（Ed25519 签名） |
| GET | `/api/trace/:traceCode` | 溯源时间轴查询 |
| GET | `/api/documents` | 单证列表 |
| POST | `/api/documents/upload` | 上传单证（算 SHA-256） |
| POST | `/api/documents/verify` | 单证验真 |
| GET | `/api/documents/:docId/download` | 下载单证原件 |

## 七、测试

```bash
cd contracts
node test.js
```

覆盖：创世区块、PoW 挖矿、整链校验、篡改检测。
