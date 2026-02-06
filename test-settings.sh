#!/bin/bash

# 测试自定义上传参数功能

echo "🧪 测试手动设置图片上传参数功能"
echo "================================"

# 测试1: 自定义文件命名模板
echo "📋 测试1: 自定义文件命名模板 - 仅MD5"
curl -s -X POST \
  -F "image=@/tmp/test.png" \
  -F 'uploadSettings={"nameTemplate":"{md5}.{extName}","uploadPrefix":"custom/"}' \
  http://localhost:3000/api/upload/direct | jq '.data.fileName'

echo ""

# 测试2: 图片质量压缩
echo "📋 测试2: 图片质量压缩 - 60%"
curl -s -X POST \
  -F "image=@/tmp/test2.png" \
  -F 'uploadSettings={"nameTemplate":"compressed_{timestamp}.{extName}","imageQuality":"60"}' \
  http://localhost:3000/api/upload/direct | jq '.data | {fileName, size, processed}'

echo ""

# 测试3: 尺寸限制
echo "📋 测试3: 尺寸限制 - 最大500px"
curl -s -X POST \
  -F "image=@/tmp/test2.png" \
  -F 'uploadSettings={"nameTemplate":"resized_{timestamp}.{extName}","imageSizeLimit":"500"}' \
  http://localhost:3000/api/upload/direct | jq '.data | {fileName, size, processed}'

echo ""

# 测试4: 重复文件处理 - 跳过
echo "📋 测试4: 重复文件处理 - 跳过模式"
curl -s -X POST \
  -F "image=@/tmp/test.png" \
  -F 'uploadSettings={"nameTemplate":"{md5}.{extName}","uploadPrefix":"custom/","duplicateHandle":"skip"}' \
  http://localhost:3000/api/upload/direct | jq '.data | {fileName, skipped}'

echo ""

# 测试5: 自定义前缀
echo "📋 测试5: 自定义前缀路径"
curl -s -X POST \
  -F "image=@/tmp/test.png" \
  -F 'uploadSettings={"nameTemplate":"{originalName}_{random}.{extName}","uploadPrefix":"gallery/2026/"}' \
  http://localhost:3000/api/upload/direct | jq '.data.fileName'

echo ""
echo "✅ 所有测试完成！"