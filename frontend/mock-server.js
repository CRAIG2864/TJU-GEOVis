/**
 * 模拟后端API - 用于前端本地测试
 */

const http = require('http');

// 生成模拟数据
function generateMockData(nSamples = 1000) {
  const labels = [];
  const embedding = [];
  const uncertainties = [];
  const confidences = [];
  
  for (let i = 0; i < nSamples; i++) {
    const label = Math.floor(Math.random() * 10);
    labels.push(label);
    
    const centerX = (label % 5) * 2 - 4;
    const centerY = Math.floor(label / 5) * 3 - 1.5;
    
    embedding.push([
      centerX + (Math.random() - 0.5) * 1.5,
      centerY + (Math.random() - 0.5) * 1.5
    ]);
    
    uncertainties.push(Math.random() * 0.5 + 0.1);
    confidences.push(Math.random() * 0.5 + 0.5);
  }
  
  return { labels, embedding, uncertainties, confidences };
}

function generateIterationHistory(n = 100) {
  const risk = [];
  let curr = 100 + Math.random() * 50;
  for (let i = 0; i < n; i++) {
    risk.push(curr);
    curr *= 0.95 + Math.random() * 0.03;
  }
  return { risk, eigenvalues: [] };
}

function generateInfoMatrix(n = 100) {
  const matrix = [];
  for (let i = 0; i < n; i++) {
    const row = [];
    for (let j = 0; j < n; j++) {
      if (i === j) row.push(1);
      else {
        const same = Math.floor(i / 10) === Math.floor(j / 10);
        row.push(same ? Math.random() * 0.5 + 0.3 : Math.random() * 0.3 - 0.15);
      }
    }
    matrix.push(row);
  }
  return { matrix, row_order: [...Array(n).keys()], cluster_boundaries: [0,10,20,30,40,50,60,70,80,90] };
}

let currentData = null, currentN = 0;

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  
  if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return; }
  
  const url = req.url.split('?')[0];
  
  if (req.method === 'GET' && url === '/api/datasets') {
    res.end(JSON.stringify({ datasets: ['mnist', 'fashion_mnist', 'cifar10'] }));
  } else if (req.method === 'POST' && url === '/api/load') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      const { dataset, n_samples } = JSON.parse(body);
      currentN = n_samples || 1000;
      currentData = generateMockData(currentN);
      console.log(`[Mock] 加载: ${dataset}, ${currentN}点`);
      res.end(JSON.stringify({
        success: true, n_points: currentN, n_features: 784,
        labels: currentData.labels,
        label_names: ['0','1','2','3','4','5','6','7','8','9']
      }));
    });
  } else if (req.method === 'POST' && url === '/api/embed') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      const { params } = JSON.parse(body);
      console.log(`[Mock] 降维: tau=${params?.tau}, lambda=${params?.lambda}`);
      setTimeout(() => {
        if (!currentData) currentData = generateMockData(1000);
        res.end(JSON.stringify({
          embedding: currentData.embedding,
          uncertainties: currentData.uncertainties,
          confidences: currentData.confidences,
          iteration_history: generateIterationHistory(params?.n_iterations || 100)
        }));
      }, 500);
    });
  } else if (req.method === 'GET' && url === '/api/info_matrix') {
    res.end(JSON.stringify(generateInfoMatrix(Math.min(currentN || 100, 100))));
  } else if (req.method === 'POST' && url === '/api/set_goal') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      const { goal_type } = JSON.parse(body);
      console.log(`[Mock] 目标: ${goal_type}`);
      res.end(JSON.stringify({
        success: true,
        goal_ellipse: { center: [0,0], radii: [1.5,0.8], rotation: 30 }
      }));
    });
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not found' }));
  }
}).listen(8000, () => {
  console.log('\n🚀 Mock Server 运行在 http://localhost:8000\n');
});