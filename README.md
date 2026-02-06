# MinIO 图床上传工具

基于 PicGo Web Uploader 插件的 MinIO 图床上传工具，提供简单易用的 Web 界面和 API 接口。

## 功能特性

- 🖼️ **多种上传方式**：支持拖拽上传、文件选择上传、批量上传
- 🔗 **多种链接格式**：支持直接链接和 Markdown 格式链接复制
- 📱 **响应式设计**：支持桌面端和移动端
- 🗂️ **图片库管理**：查看、删除已上传的图片
- ⚙️ **配置信息**：查看系统配置和 API 端点
- 🚀 **PicGo 兼容**：支持 PicGo Web Uploader 插件
- 📁 **自定义命名**：支持灵活的文件命名模板 (如: `{year}/{month}/{day}/{md5}.{extName}`)
- ⚙️ **手动参数设置**：支持自定义文件名模板、目录前缀、图片质量、尺寸限制、重名处理等

## 快速开始

### 1. 环境要求

- Node.js 16+
- MinIO 服务器

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置：

```bash
cp .env.example .env
```

配置说明：
- `MINIO_ENDPOINT`: MinIO 服务器地址
- `MINIO_PORT`: MinIO 服务器端口
- `MINIO_ACCESS_KEY`: MinIO 访问密钥
- `MINIO_SECRET_KEY`: MinIO 私有密钥
- `MINIO_BUCKET`: 存储桶名称
- `PORT`: Web 服务端口
- `FILE_NAME_TEMPLATE`: 文件命名模板 (支持多种变量)

### 4. 启动 MinIO 服务器

使用 Docker 快速启动 MinIO：

```bash
docker run -p 9000:9000 -p 9001:9001 \\
  -e "MINIO_ROOT_USER=minioadmin" \\
  -e "MINIO_ROOT_PASSWORD=minioadmin" \\
  -v /data:/data \\
  quay.io/minio/minio server /data --console-address ":9001"
```

### 5. 启动应用

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

访问 `http://localhost:3000` 打开 Web 界面。

## 文件命名配置

### 支持的命名变量

- `{year}` - 年份 (如: 2026)
- `{month}` - 月份 (01-12)
- `{day}` - 日期 (01-31)
- `{timestamp}` - 时间戳
- `{random}` - 随机字符串
- `{md5}` - 文件MD5哈希值
- `{extName}` - 文件扩展名 (不含点号)
- `{originalName}` - 原始文件名 (不含扩展名)

### 命名模板示例

```bash
# 按日期和MD5组织 (推荐)
FILE_NAME_TEMPLATE={year}/{month}/{day}/{md5}.{extName}
# 结果: 2026/01/29/f829b914fc47cfc9c0747c119c27cf1b.png

# 时间戳 + 随机字符串 (默认)
FILE_NAME_TEMPLATE={timestamp}_{random}.{extName}
# 结果: 1769697547738_5gz7b2.png

# 按年月组织 + 原始文件名
FILE_NAME_TEMPLATE={year}/{month}/{originalName}.{extName}
# 结果: 2026/01/test.png

# 简单的MD5命名
FILE_NAME_TEMPLATE={md5}.{extName}
# 结果: f829b914fc47cfc9c0747c119c27cf1b.png
```

## 手动参数设置

Web 界面提供了丰富的手动设置功能，支持以下参数：

### 📝 文件命名设置
- **预设模板**：日期+MD5、时间戳+随机、日期+原名、仅MD5
- **自定义模板**：支持完全自定义命名规则
- **目录前缀**：为所有文件添加目录前缀 (如: `avatars/` 或 `gallery/2026/`)

### 🖼️ 图片处理设置
- **图片质量**：支持原图质量或 60%-95% 压缩 (适用于 JPEG/PNG/WebP)
- **尺寸限制**：支持设置最大宽度/高度 (500px-1920px)
- **智能压缩**：自动选择最佳压缩算法

### 🔄 重名处理
- **自动重命名**：在文件名后添加时间戳避免冲突
- **覆盖同名**：直接覆盖已存在的同名文件
- **跳过重复**：跳过已存在的文件，返回现有文件链接

### 🔒 访问控制
- **公开访问**：文件可被任何人通过URL直接访问
- **私有访问**：文件需要授权才能访问 (计划功能)

### 使用示例

```bash
# 使用自定义设置上传
curl -X POST \
  -F "image=@image.jpg" \
  -F 'uploadSettings={
    "nameTemplate": "gallery/{year}/{month}/{originalName}.{extName}",
    "uploadPrefix": "website/",
    "imageQuality": "85",
    "imageSizeLimit": "1280",
    "duplicateHandle": "auto"
  }' \
  http://localhost:3000/api/upload/direct
```

## API 接口

### 上传接口

#### 1. 直接上传
```
POST /api/upload/direct
Content-Type: multipart/form-data

参数：
- image: 图片文件

响应：
{
  "success": true,
  "data": {
    "url": "图片URL",
    "fileName": "文件名",
    "originalName": "原始文件名",
    "size": 文件大小,
    "mimeType": "文件类型"
  }
}
```

#### 2. PicGo 兼容上传
```
POST /api/upload/picgo
Content-Type: multipart/form-data

参数：
- file: 图片文件

响应：
{
  "success": true,
  "data": {
    "url": "图片URL"
  }
}
```

#### 3. 批量上传
```
POST /api/upload/multiple
Content-Type: multipart/form-data

参数：
- images[]: 多个图片文件

响应：
{
  "success": true,
  "data": {
    "uploaded": [上传成功的文件],
    "errors": [上传失败的文件]
  }
}
```

### 管理接口

#### 1. 获取图片列表
```
GET /api/images
```

#### 2. 删除图片
```
DELETE /api/images/:fileName
```

#### 3. 获取配置信息
```
GET /api/config
```

#### 4. 健康检查
```
GET /health
```

## PicGo 配置

在 PicGo 中配置 Web Uploader 插件：

1. 安装 `picgo-plugin-web-uploader` 插件
2. 配置上传地址：`http://localhost:3000/api/upload/picgo`
3. 参数名：`file`
4. JSON 路径：`data.url`

## 目录结构

```
├── config/                 # 配置文件
│   ├── minio.js            # MinIO 配置
│   ├── picgo-uploader.js   # PicGo 上传器
│   └── picgo-config.json   # PicGo 配置
├── public/                 # 静态文件
│   └── index.html          # Web 界面
├── uploads/                # 临时上传目录
├── server.js               # 服务器主文件
├── package.json            # 项目配置
├── .env                    # 环境变量
└── README.md               # 说明文档
```

## 注意事项

1. 确保 MinIO 服务器正常运行并且网络可访问
2. 图片文件大小限制为 10MB
3. 支持的图片格式：JPEG, PNG, GIF, WebP
4. 存储桶会自动创建并设置为公开读取权限

## 故障排除

### MinIO 连接失败
- 检查 MinIO 服务器是否运行
- 确认网络连接和端口是否开放
- 验证访问密钥是否正确

### 图片上传失败
- 检查文件格式和大小限制
- 确认存储桶权限设置
- 查看服务器日志获取详细错误信息

### Web 界面无法访问
- 确认应用服务器是否正常启动
- 检查端口是否被占用
- 查看控制台错误信息

## 许可证

MIT License