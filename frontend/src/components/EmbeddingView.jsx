/**
 * 视图A：主嵌入散点图
 * 
 * 功能需求：
 * - 显示2D嵌入结果
 * - 颜色编码类别（用 labels 数组）
 * - 点大小编码不确定性（用 uncertainties 数组）
 * - 透明度编码置信度（用 confidences 数组）
 * - 支持框选（brush）选择多个点
 * - 选中的点需要高亮
 */

import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import useStore from '../store/globalState';

// 预定义10种类别颜色（用于MNIST等10分类数据）
const CATEGORY_COLORS = d3.schemeTableau10;

const EmbeddingView = ({ width = 500, height = 500 }) => {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  
  // 从全局状态获取数据
  const embedding = useStore((state) => state.embedding);
  const labels = useStore((state) => state.labels);
  const labelNames = useStore((state) => state.labelNames);
  const uncertainties = useStore((state) => state.uncertainties);
  const confidences = useStore((state) => state.confidences);
  const selectedIndices = useStore((state) => state.selectedIndices);
  const hoveredIndex = useStore((state) => state.hoveredIndex);
  const goalEllipse = useStore((state) => state.goalEllipse);
  const isEmbedding = useStore((state) => state.isEmbedding);
  
  // Actions
  const setSelectedIndices = useStore((state) => state.setSelectedIndices);
  const setHoveredIndex = useStore((state) => state.setHoveredIndex);
  
  // 边距配置
  const margin = { top: 20, right: 20, bottom: 40, left: 40 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  
  // 计算比例尺
  const scales = useMemo(() => {
    if (!embedding || embedding.length === 0) {
      return null;
    }
    
    const xExtent = d3.extent(embedding, d => d[0]);
    const yExtent = d3.extent(embedding, d => d[1]);
    
    // 添加一些padding
    const xPadding = (xExtent[1] - xExtent[0]) * 0.05 || 1;
    const yPadding = (yExtent[1] - yExtent[0]) * 0.05 || 1;
    
    const xScale = d3.scaleLinear()
      .domain([xExtent[0] - xPadding, xExtent[1] + xPadding])
      .range([0, innerWidth]);
    
    const yScale = d3.scaleLinear()
      .domain([yExtent[0] - yPadding, yExtent[1] + yPadding])
      .range([innerHeight, 0]);
    
    // 不确定性映射到点大小
    const sizeScale = d3.scaleLinear()
      .domain(d3.extent(uncertainties) || [0, 1])
      .range([3, 12]);
    
    // 置信度映射到透明度
    const opacityScale = d3.scaleLinear()
      .domain([0, 1])
      .range([0.3, 1]);
    
    return { xScale, yScale, sizeScale, opacityScale };
  }, [embedding, uncertainties, innerWidth, innerHeight]);
  
  // 绑定D3渲染
  useEffect(() => {
    if (!svgRef.current || !scales) return;
    
    const svg = d3.select(svgRef.current);
    const { xScale, yScale, sizeScale, opacityScale } = scales;
    
    // 清空之前的内容
    svg.selectAll('*').remove();
    
    // 创建主group
    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);
    
    // 绘制坐标轴
    const xAxis = d3.axisBottom(xScale).ticks(5);
    const yAxis = d3.axisLeft(yScale).ticks(5);
    
    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis);
    
    g.append('g')
      .attr('class', 'y-axis')
      .call(yAxis);
    
    // 创建绘图区域
    const plotArea = g.append('g').attr('class', 'plot-area');
    
    // 绘制目标椭圆（如果存在）
    if (goalEllipse) {
      const { center, radii, rotation } = goalEllipse;
      plotArea.append('ellipse')
        .attr('cx', xScale(center[0]))
        .attr('cy', yScale(center[1]))
        .attr('rx', Math.abs(xScale(radii[0]) - xScale(0)))
        .attr('ry', Math.abs(yScale(radii[1]) - yScale(0)))
        .attr('transform', `rotate(${rotation}, ${xScale(center[0])}, ${yScale(center[1])})`)
        .attr('fill', 'none')
        .attr('stroke', '#ff6b6b')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '5,5')
        .attr('opacity', 0.8);
    }
    
    // 绘制数据点
    const points = plotArea.selectAll('.data-point')
      .data(embedding)
      .join('circle')
      .attr('class', 'data-point')
      .attr('cx', d => xScale(d[0]))
      .attr('cy', d => yScale(d[1]))
      .attr('r', (d, i) => uncertainties[i] ? sizeScale(uncertainties[i]) : 4)
      .attr('fill', (d, i) => CATEGORY_COLORS[labels[i] % CATEGORY_COLORS.length])
      .attr('opacity', (d, i) => confidences[i] ? opacityScale(confidences[i]) : 0.7)
      .attr('stroke', (d, i) => selectedIndices.has(i) ? '#333' : 'none')
      .attr('stroke-width', (d, i) => selectedIndices.has(i) ? 2 : 0)
      .style('cursor', 'pointer');
    
    // 悬停交互
    points
      .on('mouseenter', (event, d) => {
        const index = embedding.indexOf(d);
        setHoveredIndex(index);
        
        // 显示tooltip
        const tooltip = d3.select(tooltipRef.current);
        tooltip
          .style('display', 'block')
          .style('left', `${event.pageX + 10}px`)
          .style('top', `${event.pageY - 10}px`)
          .html(`
            <div class="tooltip-row"><span>索引:</span><span>${index}</span></div>
            <div class="tooltip-row"><span>类别:</span><span>${labelNames[labels[index]] || labels[index]}</span></div>
            <div class="tooltip-row"><span>坐标:</span><span>(${d[0].toFixed(2)}, ${d[1].toFixed(2)})</span></div>
            ${uncertainties[index] ? `<div class="tooltip-row"><span>不确定性:</span><span>${uncertainties[index].toFixed(3)}</span></div>` : ''}
          `);
      })
      .on('mouseleave', () => {
        setHoveredIndex(null);
        d3.select(tooltipRef.current).style('display', 'none');
      });
    
    // 框选交互
    const brush = d3.brush()
      .extent([[0, 0], [innerWidth, innerHeight]])
      .on('end', (event) => {
        if (!event.selection) {
          setSelectedIndices(new Set());
          return;
        }
        
        const [[x0, y0], [x1, y1]] = event.selection;
        const selected = new Set();
        
        embedding.forEach((point, i) => {
          const px = xScale(point[0]);
          const py = yScale(point[1]);
          if (px >= x0 && px <= x1 && py >= y0 && py <= y1) {
            selected.add(i);
          }
        });
        
        setSelectedIndices(selected);
        
        // 清除brush selection视觉效果
        g.select('.brush').call(brush.move, null);
      });
    
    g.append('g')
      .attr('class', 'brush')
      .call(brush);
    
  }, [embedding, labels, labelNames, uncertainties, confidences, selectedIndices, goalEllipse, scales, margin, innerWidth, innerHeight, setSelectedIndices, setHoveredIndex]);
  
  // 高亮悬停的点
  useEffect(() => {
    if (!svgRef.current) return;
    
    d3.select(svgRef.current)
      .selectAll('.data-point')
      .attr('stroke', (d, i) => {
        if (i === hoveredIndex) return '#000';
        if (selectedIndices.has(i)) return '#333';
        return 'none';
      })
      .attr('stroke-width', (d, i) => {
        if (i === hoveredIndex) return 3;
        if (selectedIndices.has(i)) return 2;
        return 0;
      });
  }, [hoveredIndex, selectedIndices]);
  
  return (
    <div className="view-panel embedding-view">
      <div className="view-panel-header">
        <h3>📊 嵌入散点图</h3>
        {embedding.length > 0 && (
          <span className="status-item">{embedding.length} 个数据点</span>
        )}
      </div>
      <div className="view-panel-content" style={{ position: 'relative' }}>
        {isEmbedding && (
          <div className="loading-overlay">
            <div className="loading-spinner"></div>
          </div>
        )}
        
        {embedding.length === 0 ? (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column',
            alignItems: 'center', 
            justifyContent: 'center',
            height: '100%',
            color: '#999'
          }}>
            <p>请先加载数据集并执行降维</p>
          </div>
        ) : (
          <>
            <svg ref={svgRef} width={width} height={height}></svg>
            
            {/* 图例 */}
            <div className="legend">
              {labelNames.map((name, i) => (
                <div key={i} className="legend-item">
                  <div 
                    className="legend-color" 
                    style={{ backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                  ></div>
                  <span>{name}</span>
                </div>
              ))}
            </div>
          </>
        )}
        
        {/* Tooltip */}
        <div 
          ref={tooltipRef} 
          className="tooltip" 
          style={{ display: 'none', position: 'fixed' }}
        ></div>
      </div>
    </div>
  );
};

export default EmbeddingView;
