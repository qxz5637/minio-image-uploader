const path = require('path');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

class ImageUploader {
  constructor(minioConfig) {
    this.minioConfig = minioConfig;
    this.fileNameTemplate = process.env.FILE_NAME_TEMPLATE || '{timestamp}.{extName}';
  }

  calculateMD5(buffer) {
    return crypto.createHash('md5').update(buffer).digest('hex');
  }

  generateFileName(originalName, buffer = null, customSettings = {}, convertedFormat = null) {
    const ext = path.extname(originalName);
    const actualExt = convertedFormat ? `.${convertedFormat}` : ext;
    const extName = actualExt.slice(1);
    const baseName = path.basename(originalName, ext);
    const now = new Date();
    
    const variables = {
      year: now.getFullYear().toString(),
      month: (now.getMonth() + 1).toString().padStart(2, '0'),
      day: now.getDate().toString().padStart(2, '0'),
      timestamp: Date.now().toString(),
      random: Math.random().toString(36).substring(2, 8),
      md5: buffer ? this.calculateMD5(buffer) : '',
      extName: extName,
      originalName: baseName
    };

    let fileName = customSettings.nameTemplate || this.fileNameTemplate;
    
    // 使用自定义前缀或环境变量默认前缀
    const uploadPrefix = customSettings.uploadPrefix !== undefined ? 
      customSettings.uploadPrefix : 
      (process.env.UPLOAD_PREFIX || '');
    
    if (uploadPrefix) {
      fileName = uploadPrefix + fileName;
    }
    
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`\\{${key}\\}`, 'g');
      fileName = fileName.replace(regex, value);
    });

    return fileName;
  }

  async processImage(buffer, originalName, settings = {}) {
    const originalSizeBytes = buffer.length;
    
    return {
      buffer: buffer,
      originalSize: originalSizeBytes,
      processedSize: originalSizeBytes,
      wasCompressed: false,
      autoCompressed: false,
      convertedFormat: null
    };
  }

  async handleDuplicateFile(fileName, settings = {}) {
    const { duplicateHandle } = settings;
    
    switch (duplicateHandle) {
      case 'overwrite':
        return { fileName, shouldUpload: true };
      
      case 'skip':
        try {
          await this.minioConfig.client.statObject(this.minioConfig.bucketName, fileName);
          return { fileName, shouldUpload: false, message: '文件已存在，跳过上传' };
        } catch (error) {
          return { fileName, shouldUpload: true };
        }
      
      case 'auto':
      default:
        try {
          await this.minioConfig.client.statObject(this.minioConfig.bucketName, fileName);
          // 文件存在，需要重命名
          const ext = path.extname(fileName);
          const nameWithoutExt = fileName.slice(0, -ext.length);
          const timestamp = Date.now();
          const newFileName = `${nameWithoutExt}_${timestamp}${ext}`;
          return { fileName: newFileName, shouldUpload: true };
        } catch (error) {
          // 文件不存在，可以直接使用原文件名
          return { fileName, shouldUpload: true };
        }
    }
  }

  validateImageFile(file) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 10 * 1024 * 1024;

    if (!allowedTypes.includes(file.mimetype)) {
      return {
        valid: false,
        error: `不支持的文件类型: ${file.mimetype}. 支持的类型: ${allowedTypes.join(', ')}`
      };
    }

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `文件大小超出限制: ${Math.round(file.size / 1024 / 1024 * 100) / 100}MB > 10MB`
      };
    }

    return { valid: true };
  }
}

module.exports = ImageUploader;