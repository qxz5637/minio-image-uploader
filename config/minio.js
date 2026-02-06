const Minio = require('minio');
require('dotenv').config();

class MinioConfig {
  constructor() {
    this.currentConfig = {
      endPoint: process.env.MINIO_ENDPOINT || 'localhost',
      port: parseInt(process.env.MINIO_PORT) || 9000,
      useSSL: process.env.MINIO_USE_SSL === 'true',
      accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
      bucketName: process.env.MINIO_BUCKET || 'images',
      customDomain: process.env.CUSTOM_DOMAIN || `http://${process.env.MINIO_ENDPOINT}:${process.env.MINIO_PORT}`
    };
    
    this.client = new Minio.Client({
      endPoint: this.currentConfig.endPoint,
      port: this.currentConfig.port,
      useSSL: this.currentConfig.useSSL,
      accessKey: this.currentConfig.accessKey,
      secretKey: this.currentConfig.secretKey
    });
    
    this.bucketName = this.currentConfig.bucketName;
    this.customDomain = this.currentConfig.customDomain;
  }

  // 动态更新MinIO配置
  updateConfig(newConfig) {
    this.currentConfig = { ...this.currentConfig, ...newConfig };
    
    // 重新创建客户端连接
    this.client = new Minio.Client({
      endPoint: this.currentConfig.endPoint || this.currentConfig.endpoint,
      port: this.currentConfig.port,
      useSSL: this.currentConfig.useSSL,
      accessKey: this.currentConfig.accessKey,
      secretKey: this.currentConfig.secretKey
    });
    
    this.bucketName = this.currentConfig.bucketName;
    this.customDomain = this.currentConfig.customDomain;
    
    console.log(`MinIO配置已更新: ${this.currentConfig.endPoint || this.currentConfig.endpoint}:${this.currentConfig.port}/${this.bucketName}`);
  }

  async initializeBucket() {
    try {
      const exists = await this.client.bucketExists(this.bucketName);
      if (!exists) {
        await this.client.makeBucket(this.bucketName, 'us-east-1');
        console.log(`Bucket '${this.bucketName}' created successfully.`);
        
        const policy = {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${this.bucketName}/*`]
            }
          ]
        };
        
        await this.client.setBucketPolicy(this.bucketName, JSON.stringify(policy));
        console.log(`Bucket '${this.bucketName}' policy set to public read.`);
      } else {
        console.log(`Bucket '${this.bucketName}' already exists.`);
      }
    } catch (error) {
      console.error('Error initializing bucket:', error);
      throw error;
    }
  }

  async uploadFile(fileName, filePath, contentType) {
    try {
      const metadata = {
        'Content-Type': contentType
      };
      
      await this.client.fPutObject(this.bucketName, fileName, filePath, metadata);
      const url = `${this.customDomain}/${this.bucketName}/${fileName}`;
      
      console.log(`File uploaded successfully. URL: ${url}`);
      return url;
    } catch (error) {
      console.error('Error uploading file:', error);
      throw error;
    }
  }

  async uploadBuffer(fileName, buffer, contentType) {
    try {
      const metadata = {
        'Content-Type': contentType,
        'Content-Length': buffer.length
      };
      
      await this.client.putObject(this.bucketName, fileName, buffer, buffer.length, metadata);
      const url = `${this.customDomain}/${this.bucketName}/${fileName}`;
      
      console.log(`Buffer uploaded successfully. URL: ${url}`);
      return url;
    } catch (error) {
      console.error('Error uploading buffer:', error);
      throw error;
    }
  }

  async deleteFile(fileName) {
    try {
      await this.client.removeObject(this.bucketName, fileName);
      console.log(`File '${fileName}' deleted successfully.`);
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  }

  async listFiles(prefix = '') {
    try {
      const files = [];
      const stream = this.client.listObjects(this.bucketName, prefix, true);
      
      return new Promise((resolve, reject) => {
        stream.on('data', (obj) => {
          files.push({
            name: obj.name,
            size: obj.size,
            lastModified: obj.lastModified,
            url: `${this.customDomain}/${this.bucketName}/${obj.name}`
          });
        });
        
        stream.on('end', () => resolve(files));
        stream.on('error', reject);
      });
    } catch (error) {
      console.error('Error listing files:', error);
      throw error;
    }
  }
}

module.exports = MinioConfig;