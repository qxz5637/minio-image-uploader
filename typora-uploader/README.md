# MinIO Typora 上传工具

这是一个专门为 Typora 设计的 MinIO 图片上传工具，可以编译成 Windows 可执行文件。

## 功能特性

- ✅ 支持单张图片上传
- ✅ 支持自定义文件命名规则
- ✅ 支持图片压缩和尺寸调整
- ✅ 可配置的上传参数
- ✅ 可编译为独立可执行文件
- ✅ 支持 Typora 自定义命令调用

## 安装步骤

### 1. 安装依赖

```bash
npm install
```

### 2. 配置上传参数

编辑 `config.json` 文件，修改以下参数：

```json
{
  "apiUrl": "http://your-server:3000/api/upload/direct",
  "customDomain": "https://your-domain.com",
  "uploadSettings": {
    "nameTemplate": "{year}/{month}/{day}/{md5}.{extName}",
    "uploadPrefix": "",
    "imageQuality": "85",
    "imageSizeLimit": "1280",
    "duplicateHandle": "auto"
  }
}
```

### 3. 编译为可执行文件

```bash
npm run build
```

编译完成后，会生成 `minio-uploader.exe` 文件。

## 在 Typora 中配置

1. 打开 Typora 的偏好设置
2. 选择"图像"选项卡
3. 点击"上传服务"下拉菜单，选择"自定义命令"
4. 在命令栏中填写：
   ```
   "C:\\path\\to\\minio-uploader.exe"
   ```
   （注意将路径替换为你实际放置 exe 文件的路径）
5. 点击"测试上传"按钮验证配置是否正确

## 配置说明

### apiUrl
- 上传接口的完整URL
- 示例：`http://localhost:3000/api/upload/direct`

### customDomain
- 自定义域名（可选）
- 用于替换返回的图片URL中的服务器地址
- 示例：`https://cdn.example.com`

### uploadSettings

#### nameTemplate
- 文件命名模板
- 支持的变量：
  - `{year}` - 年份
  - `{month}` - 月份
  - `{day}` - 日期
  - `{timestamp}` - 时间戳
  - `{random}` - 随机字符串
  - `{md5}` - 文件MD5哈希值
  - `{extName}` - 文件扩展名
  - `{originalName}` - 原始文件名

#### uploadPrefix
- 上传文件的前缀目录
- 示例：`blog/` 或 `images/2024/`

#### imageQuality
- 图片质量（1-100）
- 适用于 JPEG、PNG、WebP 格式
- 推荐值：85

#### imageSizeLimit
- 图片最大尺寸（像素）
- 会按比例缩放图片
- 推荐值：1280

#### duplicateHandle
- 重名处理方式
- 可选值：
  - `auto` - 自动重命名
  - `overwrite` - 覆盖同名文件
  - `skip` - 跳过重复文件

## 使用示例

### 命令行使用

```bash
# 上传单张图片
minio-uploader.exe C:\Users\User\Pictures\image.png

# 在其他程序中调用
node index.js /path/to/image.jpg
```

### Typora 中的使用

配置完成后，在 Typora 中：
1. 直接拖拽图片到编辑器
2. 或使用"插入图片"功能
3. 图片会自动上传并替换为在线链接

## 常见问题

### 上传失败
- 检查服务器是否正常运行
- 确认 apiUrl 配置正确
- 查看服务器日志获取详细错误信息

### 图片URL不正确
- 检查 customDomain 配置
- 确认 MinIO 服务器的外网访问地址

### 编译失败
- 确保 Node.js 版本 >= 18
- 删除 node_modules 重新安装依赖
- 检查 pkg 工具是否正确安装

## 技术支持

如有问题，请查看：
- 服务器日志
- Typora 的错误提示
- 命令行输出的错误信息

## 许可证

MIT License
