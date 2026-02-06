const express = require('express');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const MinioConfig = require('./config/minio');
const ImageUploader = require('./config/picgo-uploader');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});

const minioConfig = new MinioConfig();
const picgoUploader = new ImageUploader(minioConfig);

// 配置文件路径
const CONFIG_FILE = path.join(__dirname, 'config.json');

// 加载保存的配置
function loadSavedConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const savedConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
      console.log('加载保存的配置:', savedConfig);
      if (savedConfig.minio) {
        minioConfig.updateConfig(savedConfig.minio);
      }
    }
  } catch (error) {
    console.warn('加载配置文件失败:', error.message);
  }
}

// 保存配置到文件
function saveConfig(config) {
  try {
    let currentConfig = {};
    if (fs.existsSync(CONFIG_FILE)) {
      currentConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }
    
    const updatedConfig = { ...currentConfig, ...config };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(updatedConfig, null, 2));
    console.log('配置已保存到文件');
    return true;
  } catch (error) {
    console.error('保存配置失败:', error.message);
    return false;
  }
}

app.post('/api/upload/direct', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: '没有上传文件'
      });
    }

    const validation = picgoUploader.validateImageFile(req.file);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.error
      });
    }

    // 解析自定义上传设置
    let uploadSettings = {};
    try {
      if (req.body.uploadSettings) {
        uploadSettings = JSON.parse(req.body.uploadSettings);
      }
    } catch (error) {
      console.error('Error parsing upload settings:', error);
    }

    // 处理图片
    const processResult = await picgoUploader.processImage(
      req.file.buffer, 
      req.file.originalname, 
      uploadSettings
    );

    // 生成文件名（使用处理后的buffer计算MD5和格式转换信息）
    const fileName = picgoUploader.generateFileName(
      req.file.originalname, 
      processResult.buffer, 
      uploadSettings,
      processResult.convertedFormat
    );

    // 处理重复文件
    const duplicateResult = await picgoUploader.handleDuplicateFile(fileName, uploadSettings);
    
    if (!duplicateResult.shouldUpload) {
      return res.json({
        success: true,
        message: duplicateResult.message || '文件已存在',
        data: {
          url: `${process.env.CUSTOM_DOMAIN}/${process.env.MINIO_BUCKET}/${duplicateResult.fileName}`,
          fileName: duplicateResult.fileName,
          originalName: req.file.originalname,
          skipped: true
        }
      });
    }

    // 上传文件
    const url = await minioConfig.uploadBuffer(
      duplicateResult.fileName, 
      processResult.buffer, 
      req.file.mimetype
    );

    res.json({
      success: true,
      message: '上传成功',
      data: {
        url: url,
        fileName: duplicateResult.fileName,
        originalName: req.file.originalname,
        originalSize: processResult.originalSize,
        processedSize: processResult.processedSize,
        mimeType: req.file.mimetype,
        compressed: processResult.wasCompressed,
        autoCompressed: processResult.autoCompressed,
        compressionRatio: processResult.wasCompressed ? 
          ((processResult.originalSize - processResult.processedSize) / processResult.originalSize * 100).toFixed(1) + '%' : 
          null,
        settings: uploadSettings,
        processingError: processResult.error || null
      }
    });

  } catch (error) {
    console.error('Direct upload error:', error);
    res.status(500).json({
      success: false,
      message: '上传失败',
      error: error.message
    });
  }
});

app.post('/api/upload/picgo', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: '没有上传文件'
      });
    }

    const validation = picgoUploader.validateImageFile(req.file);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.error
      });
    }

    const fileName = picgoUploader.generateFileName(req.file.originalname, req.file.buffer);
    const url = await minioConfig.uploadBuffer(fileName, req.file.buffer, req.file.mimetype);

    res.json({
      success: true,
      message: '上传成功',
      data: {
        url: url
      }
    });

  } catch (error) {
    console.error('PicGo upload error:', error);
    res.status(500).json({
      success: false,
      message: '上传失败',
      error: error.message
    });
  }
});

app.post('/api/upload/multiple', upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: '没有上传文件'
      });
    }

    // 解析自定义上传设置
    let uploadSettings = {};
    try {
      if (req.body.uploadSettings) {
        uploadSettings = JSON.parse(req.body.uploadSettings);
      }
    } catch (error) {
      console.error('Error parsing upload settings:', error);
    }

    const results = [];
    const errors = [];

    for (const file of req.files) {
      try {
        const validation = picgoUploader.validateImageFile(file);
        if (!validation.valid) {
          errors.push({
            fileName: file.originalname,
            error: validation.error
          });
          continue;
        }

        // 处理图片
        const processResult = await picgoUploader.processImage(
          file.buffer, 
          file.originalname, 
          uploadSettings
        );

        // 生成文件名
        const fileName = picgoUploader.generateFileName(
          file.originalname, 
          processResult.buffer, 
          uploadSettings,
          processResult.convertedFormat
        );

        // 处理重复文件
        const duplicateResult = await picgoUploader.handleDuplicateFile(fileName, uploadSettings);
        
        if (!duplicateResult.shouldUpload) {
          results.push({
            url: `${process.env.CUSTOM_DOMAIN}/${process.env.MINIO_BUCKET}/${duplicateResult.fileName}`,
            fileName: duplicateResult.fileName,
            originalName: file.originalname,
            skipped: true,
            message: duplicateResult.message
          });
          continue;
        }

        // 上传文件
        const url = await minioConfig.uploadBuffer(
          duplicateResult.fileName, 
          processResult.buffer, 
          file.mimetype
        );

        results.push({
          url: url,
          fileName: duplicateResult.fileName,
          originalName: file.originalname,
          originalSize: processResult.originalSize,
          processedSize: processResult.processedSize,
          mimeType: file.mimetype,
          compressed: processResult.wasCompressed,
          autoCompressed: processResult.autoCompressed,
          compressionRatio: processResult.wasCompressed ? 
            ((processResult.originalSize - processResult.processedSize) / processResult.originalSize * 100).toFixed(1) + '%' : 
            null
        });

      } catch (error) {
        errors.push({
          fileName: file.originalname,
          error: error.message
        });
      }
    }

    res.json({
      success: results.length > 0,
      message: `成功上传 ${results.length} 个文件${errors.length > 0 ? `, ${errors.length} 个文件失败` : ''}`,
      data: {
        uploaded: results,
        errors: errors,
        settings: uploadSettings
      }
    });

  } catch (error) {
    console.error('Multiple upload error:', error);
    res.status(500).json({
      success: false,
      message: '批量上传失败',
      error: error.message
    });
  }
});

app.get('/api/images', async (req, res) => {
  try {
    const { prefix } = req.query;
    const files = await minioConfig.listFiles(prefix);
    
    res.json({
      success: true,
      data: files
    });

  } catch (error) {
    console.error('List files error:', error);
    res.status(500).json({
      success: false,
      message: '获取文件列表失败',
      error: error.message
    });
  }
});

app.delete('/api/images/:fileName', async (req, res) => {
  try {
    const { fileName } = req.params;
    await minioConfig.deleteFile(fileName);
    
    res.json({
      success: true,
      message: '文件删除成功'
    });

  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({
      success: false,
      message: '文件删除失败',
      error: error.message
    });
  }
});

app.get('/api/config', (req, res) => {
  res.json({
    success: true,
    data: {
      endpoint: minioConfig.currentConfig.endPoint,
      port: minioConfig.currentConfig.port,
      bucket: minioConfig.currentConfig.bucketName,
      customDomain: minioConfig.currentConfig.customDomain,
      maxFileSize: '10MB',
      supportedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      fileNameTemplate: process.env.FILE_NAME_TEMPLATE || '{timestamp}.{extName}',
      uploadPrefix: process.env.UPLOAD_PREFIX || '',
      supportedVariables: [
        '{year} - 年份 (2026)',
        '{month} - 月份 (01-12)',
        '{day} - 日期 (01-31)',
        '{timestamp} - 时间戳',
        '{random} - 随机字符串',
        '{md5} - 文件MD5值',
        '{extName} - 文件扩展名',
        '{originalName} - 原始文件名'
      ]
    }
  });
});

app.post('/api/test-minio', async (req, res) => {
  try {
    const { endpoint, port, accessKey, secretKey, bucket, useSSL } = req.body;
    
    // 验证必要参数
    if (!endpoint || !port || !accessKey || !secretKey || !bucket) {
      return res.status(400).json({
        success: false,
        message: '缺少必要的连接参数'
      });
    }

    // 创建临时MinIO客户端进行连接测试
    const Minio = require('minio');
    const testClient = new Minio.Client({
      endPoint: endpoint,
      port: parseInt(port),
      useSSL: useSSL === true || useSSL === 'true',
      accessKey: accessKey,
      secretKey: secretKey
    });

    // 测试连接：尝试列出存储桶或检查指定存储桶
    try {
      const bucketExists = await testClient.bucketExists(bucket);
      if (bucketExists) {
        res.json({
          success: true,
          message: `成功连接到MinIO，存储桶 "${bucket}" 存在`
        });
      } else {
        res.json({
          success: true,
          message: `成功连接到MinIO，但存储桶 "${bucket}" 不存在`,
          warning: true
        });
      }
    } catch (bucketError) {
      // 如果存储桶检查失败，尝试基本连接测试
      await testClient.listBuckets();
      res.json({
        success: true,
        message: `成功连接到MinIO，但无法访问存储桶 "${bucket}"`,
        warning: true
      });
    }

  } catch (error) {
    console.error('MinIO connection test error:', error);
    res.status(500).json({
      success: false,
      message: `连接失败: ${error.message}`
    });
  }
});

app.post('/api/update-minio-config', async (req, res) => {
  try {
    const { endpoint, port, accessKey, secretKey, bucket, useSSL, customDomain } = req.body;
    
    // 验证必要参数
    if (!endpoint || !port || !accessKey || !secretKey || !bucket) {
      return res.status(400).json({
        success: false,
        message: '缺少必要的连接参数'
      });
    }

    // 首先测试新配置的连接
    const Minio = require('minio');
    const testClient = new Minio.Client({
      endPoint: endpoint,
      port: parseInt(port),
      useSSL: useSSL === true || useSSL === 'true',
      accessKey: accessKey,
      secretKey: secretKey
    });

    // 验证连接和存储桶
    try {
      const bucketExists = await testClient.bucketExists(bucket);
      if (!bucketExists) {
        return res.status(400).json({
          success: false,
          message: `存储桶 "${bucket}" 不存在，请先创建该存储桶`
        });
      }
    } catch (testError) {
      return res.status(400).json({
        success: false,
        message: `连接测试失败: ${testError.message}`
      });
    }

    // 更新全局MinIO配置
    minioConfig.updateConfig({
      endPoint: endpoint,
      port: parseInt(port),
      useSSL: useSSL === true || useSSL === 'true',
      accessKey: accessKey,
      secretKey: secretKey,
      bucketName: bucket,
      customDomain: customDomain || `http${(useSSL === true || useSSL === 'true') ? 's' : ''}://${endpoint}:${port}`
    });

    // 保存配置到文件
    const configSaved = saveConfig({
      minio: {
        endPoint: endpoint,
        port: parseInt(port),
        useSSL: useSSL === true || useSSL === 'true',
        accessKey: accessKey,
        secretKey: secretKey,
        bucketName: bucket,
        customDomain: customDomain || `http${(useSSL === true || useSSL === 'true') ? 's' : ''}://${endpoint}:${port}`
      }
    });

    res.json({
      success: true,
      message: `MinIO配置已更新并生效${configSaved ? '，配置已保存' : '，但配置保存失败'}`
    });

  } catch (error) {
    console.error('Update MinIO config error:', error);
    res.status(500).json({
      success: false,
      message: `配置更新失败: ${error.message}`
    });
  }
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: '服务器内部错误',
    error: err.message
  });
});

async function startServer() {
  try {
    console.log('正在启动服务器...');
    
    // 加载保存的配置
    loadSavedConfig();
    
    // 尝试初始化MinIO连接，但失败时不退出
    try {
      console.log('正在初始化 MinIO 连接...');
      await minioConfig.initializeBucket();
      console.log('MinIO 初始化完成');
    } catch (error) {
      console.warn('MinIO 初始化失败:', error.message);
      console.log('服务器将在没有MinIO的情况下启动，可以在系统设置中配置MinIO连接');
    }
    
    app.listen(PORT, () => {
      console.log(`服务器运行在 http://localhost:${PORT}`);
      console.log(`MinIO 端点配置: ${minioConfig.currentConfig.endPoint}:${minioConfig.currentConfig.port}`);
      console.log(`存储桶配置: ${minioConfig.currentConfig.bucketName}`);
      console.log('可以通过系统设置页面重新配置MinIO连接');
    });
    
  } catch (error) {
    console.error('服务器启动失败:', error);
    process.exit(1);
  }
}

startServer();