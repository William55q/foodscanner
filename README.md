# FoodScan 健康配料分析助手

一款通过拍照识别食品配料表并生成健康风险评估报告的智能应用。

## 项目结构

```
foodscanner/
├── backend/
│   ├── services/
│   │   ├── ocr-service/      # OCR识别服务
│   │   ├── analysis-service/ # 成分分析服务
│   │   ├── user-service/     # 用户管理服务
│   │   └── report-service/   # 报告生成服务
│   ├── shared/                # 共享模块
│   └── database/              # 数据库相关
├── frontend/
│   ├── app/                   # React Native移动应用
│   └── web/                   # Next.js Web应用
├── config/                    # 配置文件
├── scripts/                   # 脚本文件
└── docs/                      # 文档
```

## 技术栈

### 后端
- FastAPI
- PostgreSQL
- Redis
- Neo4j

### 前端
- React Native + Expo
- Next.js

## 快速开始

### 环境要求
- Python 3.10+
- Node.js 18+
- Docker & Docker Compose

### 启动基础设施

```bash
docker-compose up -d
```

### 后端开发

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 前端开发

移动应用:
```bash
cd frontend/app
npm install
npm start
```

Web应用:
```bash
cd frontend/web
npm install
npm run dev
```

## 服务端口

- OCR Service: 8001
- Analysis Service: 8002
- User Service: 8003
- Report Service: 8004
- PostgreSQL: 5432
- Redis: 6379
- Neo4j: 7687, 7474
