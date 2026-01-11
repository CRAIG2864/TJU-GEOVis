/**
 * 视图B：信息热力图
 * 
 * 功能需求：
 * - 显示方阵热力图
 * - 颜色编码矩阵值（蓝-白-红）
 * - 按聚类重排序（用 row_order）
 * - 显示聚类边界线
 * - 联动：当视图A选中点时，高亮对应的行和列
 */

import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import useStore from '../store/globalState';

const HeatmapView = ({ width = 350, height = 350 }) => {
  const svgRef = useRef(null);
  
  // 从全局状态获取数据
  const infoMatrix = useStore((state) => state.infoMatrix);
  const rowOrder = useStore((state) => state.rowOrder);
  const clusterBoundaries = useStore((state) => state.clusterBoundaries);
  const selectedIndices = useStore((state) => state.selectedIndices);
  const isLoading = useStore((state) => state.isLoading);
  const fetchInfoMatrix = useStore((state) => state.fetchInfoMatrix);
  const setSelectedIndices = useStore((state) => state.setSelectedIndices);
  const embedding = useStore((state) => state.embedding);
  
  // 边距配置
  const margin = { top: 10, right: 10, bottom: 30, left: 30 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  
  // 当嵌入结果更新时，获取信息矩阵
  useEffect(() => {
    if (embedding.length > 0) {
      fetchInfoMatrix().catch(console.error);
    }
  }, [embedding, fetchInfoMatrix]);
  
  // 准备热力图数据
  const heatmapData = useMemo(() => {
    if (!infoMatrix || infoMatrix.length === 0) return [];
    
    const data = [];
    const n = infoMatrix.length;
    const order = rowOrder.length > 0 ? rowOrder : d3.range(n);
    
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const rowIdx = order[i];
        const colIdx = order[j];
        if (rowIdx < n && colIdx < n) {
          data.push({
            row: i,
            col: j,
            value: infoMatrix[rowIdx][colIdx],
            originalRow: rowIdx,
            originalCol: colIdx
          });
        }
      }
    }
    return data;
  }, [infoMatrix, rowOrder]);
  
  // 绑定D3渲染
  useEffect(() => {
    if (!svgRef.current) return;
    
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    
    if (heatmapData.length === 0) {
      svg.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', '#999')
        .text('执行降维后显示热力图');
      return;
    }
    
    const n = Math.sqrt(heatmapData.length);
    const cellWidth = innerWidth / n;
    const cellHeight = innerHeight / n;
    
    // 创建颜色比例尺（蓝-白-红发散色板）
    const valueExtent = d3.extent(heatmapData, d => d.value);
    const maxAbs = Math.max(Math.abs(valueExtent[0]), Math.abs(valueExtent[1]));
    
    const colorScale = d3.scaleSequential()
      .domain([-maxAbs, maxAbs])
      .interpolator(d3.interpolateRdBu);
    
    // 创建主group
    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);
    
    // 创建选中状态的lookup
    const selectedSet = new Set();
    const order = rowOrder.length > 0 ? rowOrder : d3.range(n);
    selectedIndices.forEach(idx => {
      const pos = order.indexOf(idx);
      if (pos !== -1) selectedSet.add(pos);
    });
    
    // 绘制热力图单元格
    g.selectAll('.heatmap-cell')
      .data(heatmapData)
      .join('rect')
      .attr('class', 'heatmap-cell')
      .attr('x', d => d.col * cellWidth)
      .attr('y', d => d.row * cellHeight)
      .attr('width', cellWidth)
      .attr('height', cellHeight)
      .attr('fill', d => colorScale(d.value))
      .attr('stroke', d => {
        if (selectedSet.has(d.row) || selectedSet.has(d.col)) {
          return '#333';
        }
        return 'none';
      })
      .attr('stroke-width', d => {
        if (selectedSet.has(d.row) || selectedSet.has(d.col)) {
          return 1;
        }
        return 0;
      })
      .style('cursor', 'pointer')
      .on('click', (event, d) => {
        // 点击单元格，选中对应的两个点
        setSelectedIndices(new Set([d.originalRow, d.originalCol]));
      });
    
    // 绘制聚类边界线
    if (clusterBoundaries && clusterBoundaries.length > 0) {
      clusterBoundaries.forEach(boundary => {
        const pos = order.indexOf(boundary);
        if (pos > 0 && pos < n) {
          // 水平线
          g.append('line')
            .attr('x1', 0)
            .attr('y1', pos * cellHeight)
            .attr('x2', innerWidth)
            .attr('y2', pos * cellHeight)
            .attr('stroke', '#333')
            .attr('stroke-width', 1.5);
          
          // 垂直线
          g.append('line')
            .attr('x1', pos * cellWidth)
            .attr('y1', 0)
            .attr('x2', pos * cellWidth)
            .attr('y2', innerHeight)
            .attr('stroke', '#333')
            .attr('stroke-width', 1.5);
        }
      });
    }
    
    // 简化的坐标轴（只显示边框）
    g.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'none')
      .attr('stroke', '#ddd');
    
  }, [heatmapData, clusterBoundaries, rowOrder, selectedIndices, width, height, margin, innerWidth, innerHeight, setSelectedIndices]);
  
  return (
    <div className="view-panel heatmap-view">
      <div className="view-panel-header">
        <h3>🔥 信息热力图</h3>
        {infoMatrix && (
          <span className="status-item">{infoMatrix.length}×{infoMatrix.length}</span>
        )}
      </div>
      <div className="view-panel-content" style={{ position: 'relative' }}>
        {isLoading && (
          <div className="loading-overlay">
            <div className="loading-spinner"></div>
          </div>
        )}
        <svg ref={svgRef} width={width} height={height}></svg>
        
        {/* 颜色图例 */}
        {infoMatrix && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            gap: '8px',
            marginTop: '8px',
            fontSize: '0.75rem',
            color: '#666'
          }}>
            <span>低</span>
            <div style={{
              width: '100px',
              height: '12px',
              background: 'linear-gradient(to right, #2166ac, #f7f7f7, #b2182b)',
              borderRadius: '2px'
            }}></div>
            <span>高</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default HeatmapView;
