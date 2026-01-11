# CurvaVis Frontend

信息几何引导的高维数据可视分析系统 - 前端部分

## 技术栈

- **React 18** - UI框架
- **D3.js 7** - 可视化库
- **Zustand** - 状态管理
- **Vite** - 构建工具
- **Axios** - HTTP客户端

## 项目结构

```
frontend/
├── src/
│   ├── components/           # 视图组件
│   │   ├── EmbeddingView.jsx # 视图A - 主嵌入散点图
│   │   ├── HeatmapView.jsx   # 视图B - 信息热力图
│   │   ├── LineChartView.jsx # 视图C - 收敛曲线
│   │   └── ParamsPanel.jsx   # 视图D - 参数控制面板
│   ├── store/
│   │   └── globalState.js    # 全局状态管理
│   ├── services/
│   │   └── api.js            # API服务层
│   ├── App.jsx               # 主应用组件
│   ├── main.jsx              # 入口文件
│   └── index.css             # 全局样式
├── index.html
├── package.json
└── vite.config.js
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

前端将运行在 `http://localhost:3000`

### 构建生产版本

```bash
npm run build
```

## 视图功能

### 视图A - 嵌入散点图 (EmbeddingView)
- 显示2D嵌入结果
- 颜色编码类别标签
- 点大小编码不确定性
- 透明度编码置信度
- 支持框选（brush）多选
- 显示目标椭圆

### 视图B - 信息热力图 (HeatmapView)
- 显示信息矩阵
- 发散色板（蓝-白-红）
- 聚类边界显示
- 与散点图联动高亮

### 视图C - 收敛曲线 (LineChartView)
- 显示风险值随迭代变化
- 面积填充效果
- 显示最终收敛值

### 视图D - 参数面板 (ParamsPanel)
- 数据集选择
- τ (tau) 滑块：目标强度 [0, 2]
- λ (lambda) 滑块：历史权重 [0, 5]
- 迭代次数设置
- 目标区域设置（分开/聚合）

## 联动机制

1. **框选联动**：在散点图中框选 → 热力图高亮对应行列
2. **参数联动**：调整参数 → 重新执行降维 → 更新所有视图
3. **目标联动**：设置目标区域 → 注入目标曲率 → 重新嵌入

## API依赖

前端依赖后端API（默认 `http://localhost:8000`）：

- `GET /api/datasets` - 获取数据集列表
- `POST /api/load` - 加载数据
- `POST /api/embed` - 执行降维
- `GET /api/info_matrix` - 获取信息矩阵
- `POST /api/set_goal` - 设置目标区域

## 开发者

**ysb** - 前端开发与可视化
