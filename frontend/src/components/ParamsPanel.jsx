/**
 * 视图D：参数控制面板
 * 
 * 功能需求：
 * - 数据集选择
 * - 滑块调整 tau (0-2)
 * - 滑块调整 lambda (0-5)
 * - "加载数据"按钮 → 调用 /api/load
 * - "执行降维"按钮 → 调用 /api/embed
 * - 显示当前参数配置
 */

import React, { useEffect, useState } from 'react';
import useStore from '../store/globalState';

const ParamsPanel = () => {
  // 从全局状态获取数据
  const datasets = useStore((state) => state.datasets);
  const currentDataset = useStore((state) => state.currentDataset);
  const params = useStore((state) => state.params);
  const isLoading = useStore((state) => state.isLoading);
  const isEmbedding = useStore((state) => state.isEmbedding);
  const nPoints = useStore((state) => state.nPoints);
  const error = useStore((state) => state.error);
  const goalRegion = useStore((state) => state.goalRegion);
  const selectedIndices = useStore((state) => state.selectedIndices);
  
  // Actions
  const fetchDatasets = useStore((state) => state.fetchDatasets);
  const loadDataset = useStore((state) => state.loadDataset);
  const setParams = useStore((state) => state.setParams);
  const runEmbedding = useStore((state) => state.runEmbedding);
  const setGoalRegion = useStore((state) => state.setGoalRegion);
  const clearGoalRegion = useStore((state) => state.clearGoalRegion);
  
  // 本地状态
  const [selectedDataset, setSelectedDataset] = useState('');
  const [nSamples, setNSamples] = useState(1000);
  
  // 加载数据集列表
  useEffect(() => {
    fetchDatasets();
  }, [fetchDatasets]);
  
  // 初始化选中的数据集
  useEffect(() => {
    if (datasets.length > 0 && !selectedDataset) {
      setSelectedDataset(datasets[0]);
    }
  }, [datasets, selectedDataset]);
  
  // 处理加载数据集
  const handleLoadDataset = async () => {
    if (!selectedDataset) return;
    try {
      await loadDataset(selectedDataset, nSamples);
    } catch (e) {
      console.error('加载数据失败:', e);
    }
  };
  
  // 处理执行降维
  const handleRunEmbedding = async () => {
    try {
      // 如果有目标区域，传入
      const goal = goalRegion.indices.length > 0 ? {
        indices: goalRegion.indices,
        type: goalRegion.type
      } : null;
      await runEmbedding(goal);
    } catch (e) {
      console.error('降维失败:', e);
    }
  };
  
  // 处理设置目标区域
  const handleSetGoal = async (goalType) => {
    if (selectedIndices.size === 0) {
      alert('请先在散点图中框选数据点');
      return;
    }
    try {
      await setGoalRegion(Array.from(selectedIndices), goalType);
    } catch (e) {
      console.error('设置目标区域失败:', e);
    }
  };
  
  return (
    <div className="view-panel params-panel">
      <div className="view-panel-header">
        <h3>⚙️ 参数控制</h3>
      </div>
      <div className="view-panel-content">
        {/* 错误提示 */}
        {error && (
          <div style={{ 
            background: '#ffebee', 
            color: '#c62828', 
            padding: '8px 12px', 
            borderRadius: '6px',
            marginBottom: '12px',
            fontSize: '0.85rem'
          }}>
            ⚠️ {error}
          </div>
        )}
        
        {/* 数据集选择 */}
        <div className="param-group">
          <label className="param-label">
            <span>数据集</span>
          </label>
          <select 
            className="dataset-select"
            value={selectedDataset}
            onChange={(e) => setSelectedDataset(e.target.value)}
            disabled={isLoading}
          >
            {datasets.length === 0 ? (
              <option>加载中...</option>
            ) : (
              datasets.map((ds) => (
                <option key={ds} value={ds}>{ds}</option>
              ))
            )}
          </select>
        </div>
        
        {/* 采样数量 */}
        <div className="param-group">
          <label className="param-label">
            <span>采样数量</span>
            <span>{nSamples}</span>
          </label>
          <input
            type="range"
            className="param-slider"
            min="100"
            max="5000"
            step="100"
            value={nSamples}
            onChange={(e) => setNSamples(Number(e.target.value))}
            disabled={isLoading}
          />
        </div>
        
        {/* 加载按钮 */}
        <button 
          className="btn-primary"
          onClick={handleLoadDataset}
          disabled={isLoading || !selectedDataset}
          style={{ marginBottom: '16px' }}
        >
          {isLoading ? '加载中...' : '📥 加载数据'}
        </button>
        
        <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '16px 0' }} />
        
        {/* 参数 tau */}
        <div className="param-group">
          <label className="param-label">
            <span>τ (目标强度)</span>
            <span>{params.tau.toFixed(2)}</span>
          </label>
          <input
            type="range"
            className="param-slider"
            min="0"
            max="2"
            step="0.1"
            value={params.tau}
            onChange={(e) => setParams({ tau: Number(e.target.value) })}
          />
          <div style={{ fontSize: '0.75rem', color: '#999' }}>
            0 = 无影响，2 = 很强
          </div>
        </div>
        
        {/* 参数 lambda */}
        <div className="param-group">
          <label className="param-label">
            <span>λ (历史权重)</span>
            <span>{params.lambda.toFixed(2)}</span>
          </label>
          <input
            type="range"
            className="param-slider"
            min="0"
            max="5"
            step="0.1"
            value={params.lambda}
            onChange={(e) => setParams({ lambda: Number(e.target.value) })}
          />
          <div style={{ fontSize: '0.75rem', color: '#999' }}>
            控制降维稳定性
          </div>
        </div>
        
        {/* 迭代次数 */}
        <div className="param-group">
          <label className="param-label">
            <span>迭代次数</span>
            <span>{params.nIterations}</span>
          </label>
          <input
            type="range"
            className="param-slider"
            min="10"
            max="500"
            step="10"
            value={params.nIterations}
            onChange={(e) => setParams({ nIterations: Number(e.target.value) })}
          />
        </div>
        
        {/* 执行降维按钮 */}
        <button 
          className="btn-primary"
          onClick={handleRunEmbedding}
          disabled={isEmbedding || !currentDataset}
        >
          {isEmbedding ? '计算中...' : '🚀 执行降维'}
        </button>
        
        <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '16px 0' }} />
        
        {/* 目标区域设置 */}
        <div className="param-group">
          <label className="param-label">
            <span>目标区域</span>
            <span>{selectedIndices.size > 0 ? `已选 ${selectedIndices.size} 点` : '未选择'}</span>
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className="btn-primary"
              style={{ flex: 1, padding: '8px', fontSize: '0.85rem' }}
              onClick={() => handleSetGoal('separate')}
              disabled={selectedIndices.size === 0 || isLoading}
            >
              🔀 分开
            </button>
            <button 
              className="btn-primary"
              style={{ flex: 1, padding: '8px', fontSize: '0.85rem' }}
              onClick={() => handleSetGoal('merge')}
              disabled={selectedIndices.size === 0 || isLoading}
            >
              🔗 聚合
            </button>
          </div>
          {goalRegion.indices.length > 0 && (
            <div style={{ 
              marginTop: '8px', 
              fontSize: '0.8rem', 
              color: '#667eea',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>已设置目标: {goalRegion.type === 'separate' ? '分开' : '聚合'} {goalRegion.indices.length} 个点</span>
              <button 
                onClick={clearGoalRegion}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: '#999', 
                  cursor: 'pointer',
                  fontSize: '0.8rem'
                }}
              >
                ✕ 清除
              </button>
            </div>
          )}
        </div>
        
        {/* 状态信息 */}
        {currentDataset && (
          <div style={{ 
            marginTop: '16px', 
            padding: '12px', 
            background: '#f8f9fa', 
            borderRadius: '8px',
            fontSize: '0.85rem'
          }}>
            <div><strong>当前数据集:</strong> {currentDataset}</div>
            <div><strong>数据点数:</strong> {nPoints}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ParamsPanel;
