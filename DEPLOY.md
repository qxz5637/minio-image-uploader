# 项目文件说明

## 核心文件
- `server.js` - 主服务器文件，包含所有 API 路由
- `config/minio.js` - MinIO 配置和连接管理
- `config/picgo-uploader.js` - 图片上传处理器
- `public/index.html` - Web 界面

## 配置文件
- `.env` - 环境变量配置
- `package.json` - 项目依赖和脚本
- `docker-compose.yml` - Docker 部署配置
- `Dockerfile` - Docker 镜像构建配置

## 部署方式

### 方式一：直接运行
1. 安装依赖：`npm install`
2. 启动 MinIO 服务器
3. 配置 `.env` 文件
4. 启动应用：`npm start`

### 方式二：使用启动脚本
```bash
chmod +x start.sh
./start.sh
```

### 方式三：Docker 部署
```bash
docker-compose up -d
```

## MinIO 快速启动

使用 Docker 启动 MinIO：
```bash
docker run -p 9000:9000 -p 9001:9001 \
  -e "MINIO_ROOT_USER=minioadmin" \
  -e "MINIO_ROOT_PASSWORD=minioadmin" \
  -v /data:/data \
  quay.io/minio/minio server /data --console-address ":9001"
```

访问控制台：http://localhost:9001
用户名：minioadmin
密码：minioadmin

## 功能特性

1. **拖拽上传** - 支持将图片拖拽到上传区域
2. **批量上传** - 支持同时上传多张图片
3. **实时预览** - 上传后立即显示图片预览
4. **链接复制** - 一键复制图片链接或 Markdown 格式
5. **图片管理** - 查看和删除已上传的图片
6. **响应式设计** - 支持手机和桌面端

## API 端点

- `POST /api/upload/direct` - 直接上传
- `POST /api/upload/picgo` - PicGo 兼容上传
- `POST /api/upload/multiple` - 批量上传
- `GET /api/images` - 获取图片列表
- `DELETE /api/images/:fileName` - 删除图片
- `GET /api/config` - 获取配置信息

## 注意事项

1. 图片大小限制：10MB
2. 支持格式：JPEG, PNG, GIF, WebP
3. 自动创建存储桶并设置公开读取权限
4. 确保 MinIO 服务器可访问