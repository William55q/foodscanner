"""
FoodScan OCR 服务启动脚本

使用方法:
    python start_ocr.py

或者使用 conda:
    conda run -n foodscanner python start_ocr.py
"""
import sys
import os

# 动态加载 ocr-service 模块
PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, PROJECT_ROOT)

import importlib.util
spec = importlib.util.spec_from_file_location(
    'main',
    os.path.join(PROJECT_ROOT, 'backend', 'services', 'ocr-service', 'main.py')
)
main_module = importlib.util.module_from_spec(spec)
sys.modules['backend.services.ocr-service'] = main_module
spec.loader.exec_module(main_module)

print("Starting FoodScan OCR Service on http://localhost:8001")

import uvicorn
uvicorn.run(main_module.app, host="0.0.0.0", port=8001)
