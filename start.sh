#!/bin/bash

echo "🚀 MinIO 图床上传工具启动脚本"
echo "================================"

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js"
    exit 1
fi

echo "✅ 检测到 Node.js 版本: $(node --version)"

# 检查 npm 是否安装
if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装，请先安装 npm"
    exit 1
fi

echo "✅ 检测到 npm 版本: $(npm --version)"

# 安装依赖
echo ""
echo "📦 正在安装项目依赖..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ 依赖安装成功"
else
    echo "❌ 依赖安装失败"
    exit 1
fi

# 检查配置文件
if [ ! -f ".env" ]; then
    echo ""
    echo "⚙️ 创建配置文件..."
    cp .env.example .env
    echo "✅ 已创建 .env 配置文件，请根据需要修改配置"
fi

# 检查 MinIO 连接
echo ""
echo "🔗 检查 MinIO 连接..."
echo "请确保 MinIO 服务器已启动并可访问"

# 启动应用
echo ""
echo "🌟 启动应用..."
npm start