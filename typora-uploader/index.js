#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');

// 配置文件路径
const CONFIG_FILE = path.join(__dirname, 'config.json');

// 默认配置
const DEFAULT_CONFIG = {
  apiUrl: 'http://localhost:3000/api/upload/direct',
  customDomain: '',
  uploadSettings: {
    nameTemplate: '{year}/{month}/{day}/{md5}.{extName}',
    uploadPrefix: '',
    imageQuality: '85',
    imageSizeLimit: '1280',
    duplicateHandle: 'auto'
  }
};

// 读取配置
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }
  } catch (error) {
    console.error('读取配置文件失败:', error.message);
  }
  return DEFAULT_CONFIG;
}

// 保存配置
function saveConfig(config) {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
    return true;
  } catch (error) {
    console.error('保存配置失败:', error.message);
    return false;
  }
}

// 上传图片
async function uploadImage(filePath) {
  const config = loadConfig();

  if (!fs.existsSync(filePath)) {
    console.error(`文件不存在: ${filePath}`);
    process.exit(1);
  }

  try {
    const form = new FormData();
    form.append('image', fs.createReadStream(filePath));

    // 添加上传设置
    if (config.uploadSettings) {
      form.append('uploadSettings', JSON.stringify(config.uploadSettings));
    }

    const response = await axios.post(config.apiUrl, form, {
      headers: form.getHeaders(),
      maxContentLength: Infinity,
      maxBodyLength: Infinity
    });

    if (response.data.success) {
      const imageUrl = config.customDomain 
        ? response.data.data.url.replace(config.apiUrl.split('/api')[0], config.customDomain)
        : response.data.data.url;

      console.log('Upload success');
      console.log(imageUrl);
    } else {
      console.error('Upload failed:', response.data.message);
      process.exit(1);
    }
  } catch (error) {
    console.error('Upload error:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
    process.exit(1);
  }
}

// 主函数
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Usage: minio-uploader.exe <image-path>');
    console.log('Example: minio-uploader.exe C:\\Users\\User\\Pictures\\image.png');
    process.exit(1);
  }

  const imagePath = args[0];
  await uploadImage(imagePath);
}

main();
