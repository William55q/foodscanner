# FoodScan 启动指南

## 快速启动

### 终端 1 - 启动前端
```bash
cd C:\LLM\langchain\foodscanner\frontend\web
npm run dev
```
访问 http://localhost:3000

### 终端 2 - 启动后端
```bash
cd C:\LLM\langchain\foodscanner
conda run -n foodscanner python start_ocr.py
```
后端运行在 http://localhost:8001

---

## 启动脚本说明

- `start_ocr.py` - 启动后端 OCR 服务
- `start_foodscan.bat` - Windows 批处理一键启动（可选）

---

## 注意事项

1. 确保 `.env` 文件中的 `DASHSCOPE_API_KEY` 已配置（阿里云通义千问 API Key）
2. 数据库 `foodscan.db` 已存在（如果不存在，运行 `conda run -n foodscanner python scripts/init_database_sqlite.py`）
3. 前端调用后端 API: `http://localhost:8001/api/v1/ocr/extract`

---

## 故障排除

### 后端启动报错 "ModuleNotFoundError: No module named 'backend'"
确保从项目根目录运行，并使用 conda 环境：
```bash
cd C:\LLM\langchain\foodscanner
conda run -n foodscanner python start_ocr.py
```

### 前端访问 localhost:3000 无响应
确保已执行 `npm install` 安装依赖：
```bash
cd frontend\web
npm install
npm run dev
```
