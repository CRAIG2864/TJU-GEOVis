/**
 * CurvaVis - 信息几何降维可视分析系统
 * 主应用组件
 */

import React from 'react';
import EmbeddingView from './components/EmbeddingView';
import HeatmapView from './components/HeatmapView';
import LineChartView from './components/LineChartView';
import ParamsPanel from './components/ParamsPanel';
import useStore from './store/globalState';

function App() {
  const error = useStore((state) => state.error);
  const currentDataset = useStore((state) => state.currentDataset);
  const embedding = useStore((state) => state.embedding);

  return (
    <div className="app-container">
      {/* 头部 */}
      <header className="app-header">
        <div>
          <h1>🌀 CurvaVis</h1>
          <div className="subtitle">信息几何引导的高维数据可视分析系统</div>
        </div>
        <div className="status-bar">
          <div className="status-item">
            <span 
              className={`status-dot ${currentDataset ? 'connected' : 'disconnected'}`}
            ></span>
            <span>{currentDataset ? `已加载: ${currentDataset}` : '未加载数据'}</span>
          </div>
          {embedding.length > 0 && (
            <div className="status-item">
              ✓ 嵌入完成
            </div>
          )}
        </div>
      </header>

      {/* 全局错误提示 */}
      {error && (
        <div style={{
          gridColumn: '1 / -1',
          background: '#ffebee',
          color: '#c62828',
          padding: '12px 16px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span>⚠️</span>
          <span>{error}</span>
          <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: '#999' }}>
            请检查后端服务是否启动 (localhost:8000)
          </span>
        </div>
      )}

      {/* 视图A：主嵌入散点图 - 左侧大区域 */}
      <EmbeddingView width={550} height={500} />

      {/* 视图D：参数控制面板 - 右上 */}
      <ParamsPanel />

      {/* 视图C：收敛曲线 - 右中 */}
      <LineChartView width={400} height={220} />

      {/* 视图B：热力图 - 可选显示 */}
      {embedding.length > 0 && embedding.length <= 500 && (
        <HeatmapView width={350} height={350} />
      )}
    </div>
  );
}

export default App;
