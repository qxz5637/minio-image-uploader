const express = require('express');
const app = express();
const PORT = 3000;

app.get('/', (req, res) => {
  res.send('MinIO 图床上传工具测试页面');
});

app.listen(PORT, () => {
  console.log(`测试服务器运行在 http://localhost:${PORT}`);
});