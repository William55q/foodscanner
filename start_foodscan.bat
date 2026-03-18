@echo off
REM FoodScan 启动脚本 (Windows)

echo ========================================
echo FoodScan - 健康配料分析助手
echo ========================================
echo.

REM 激活 conda 环境并启动后端服务
echo [1/2] 启动后端 OCR 服务...
call conda activate foodscanner
start "OCR Service" cmd /k "cd /d %~dp0 && python start_ocr.py"

timeout /t 2 /nobreak > nul

REM 启动前端
echo [2/2] 启动前端 Web 服务...
cd /d "%~dp0frontend\web"
start "Frontend" cmd /k "npm run dev"

echo.
echo ========================================
echo 启动完成！
echo   - 前端: http://localhost:3000
echo   - 后端: http://localhost:8001
echo ========================================
echo.
echo 按任意键退出...
pause > nul
