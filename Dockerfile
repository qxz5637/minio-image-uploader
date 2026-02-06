# 使用Node.js 18 Alpine版本作为基础镜像
FROM node:18-alpine

# 设置工作目录
WORKDIR /app

# 复制所有文件（包括node_modules）
COPY . .

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production

# 启动应用
CMD ["npm", "start"]