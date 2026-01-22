import React, { useState, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import axios from 'axios';

// Components
import ScatterPlot from './components/ScatterPlot';
import ParallelCoords from './components/ParallelCoords';
import DetailPanel from './components/DetailPanel';
import ImageGrid from './components/ImageGrid';

function App() {
  const [rawData, setRawData] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);
  
  // 类别的颜色映射
  const colorScale = useMemo(() => d3.scaleOrdinal(d3.schemeTableau10), []);

  // Fetch Data on Mount
  useEffect(() => {
    // 连接到刚才我们建立的 server.js (8000端口)
    axios.get('http://localhost:8000/api/data')
         .then(res => {
             setRawData(res.data.points);
             setIsLoading(false);
         })
         .catch(err => {
             console.error("Failed to load data", err);
             setIsLoading(false);
         });
  }, []);

  // 16维特征的索引数组 [0..15]
  const dimensions = Array.from({length: 16}, (_, i) => i);

  return (
    <div className="dashboard-grid">
      {/* 1. 顶部栏 */}
      <header className="header">
          <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
              <div style={{ width:'24px', height:'24px', background:'var(--accent)', borderRadius:'4px' }}></div>
              <h1>High-Dim Explorer: Fashion-MNIST Topology</h1>
          </div>
          <div style={{ fontSize:'12px', color:'#666' }}>
              {isLoading ? 'Connecting to Analysis Engine...' : `${rawData.length} Samples Loaded`}
          </div>
      </header>

      {/* 2. 内容区 (CSS Grid) */}
      <div className="content-area">
          
          {/* 左侧：主大屏 (Embedding) */}
          <div className="panel" style={{ gridRow: 'span 2' }}>
              <div className="panel-header">
                  <span>Projection (UMAP)</span>
                  <button className="btn-icon" onClick={() => setSelectedIds(new Set())}>Reset</button>
              </div>
              <div className="panel-body">
                  {isLoading && <div className="loading">Loading Visualization...</div>}
                  <ScatterPlot 
                      data={rawData} 
                      selectedIds={selectedIds} 
                      onSelectionChange={setSelectedIds}
                      colorScale={colorScale}
                  />
              </div>
          </div>

          {/* 右侧列容器 */}
          <div className="panel-container">
              
              {/* 右上：平行坐标 (特征对比) */}
              <div className="panel" style={{ flex: '0 0 40%' }}>
                  <div className="panel-header">Feature Signature (Select to Inspect)</div>
                  <div className="panel-body">
                      <ParallelCoords 
                          data={rawData} 
                          selectedIds={selectedIds} 
                          dimensions={dimensions}
                          colorScale={colorScale}
                      />
                  </div>
              </div>

              {/* 右中：图像网格 (Details) */}
              <div className="panel" style={{ flex: '1' }}>
                  <div className="panel-header">Raw Data Inspection</div>
                  <div className="panel-body" style={{ overflowY: 'auto' }}>
                      <ImageGrid data={rawData} selectedIds={selectedIds} />
                      {selectedIds.size === 0 && (
                          <div style={{ padding: 20, textAlign: 'center', color: '#444', fontSize: '12px' }}>
                              Brush (Box Select) the scatterplot <br/>to view raw images here.
                          </div>
                      )}
                  </div>
              </div>
              
              {/* 右下：统计面板 */}
              <div className="panel" style={{ flex: '0 0 30%' }}>
                  <div className="panel-header">Cohort Statistics</div>
                  <div className="panel-body">
                      <DetailPanel data={rawData} selectedIds={selectedIds} />
                  </div>
              </div>

          </div>

      </div>
    </div>
  );
}

export default App;
