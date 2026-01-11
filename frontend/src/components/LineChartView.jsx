/**
 * 视图C：收敛曲线
 * 
 * 功能需求：
 * - 折线图显示风险值随迭代的变化
 * - 可选：多条线显示不同特征值
 * - X轴：迭代步数
 * - Y轴：风险值
 */

import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import useStore from '../store/globalState';

const LineChartView = ({ width = 400, height = 250 }) => {
  const svgRef = useRef(null);
  
  // 从全局状态获取数据
  const iterationHistory = useStore((state) => state.iterationHistory);
  const isEmbedding = useStore((state) => state.isEmbedding);
  
  // 边距配置
  const margin = { top: 20, right: 20, bottom: 40, left: 60 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  
  // 风险值数据
  const riskData = useMemo(() => {
    if (!iterationHistory.risk || iterationHistory.risk.length === 0) {
      return [];
    }
    return iterationHistory.risk.map((value, index) => ({
      iteration: index,
      risk: value
    }));
  }, [iterationHistory.risk]);
  
  // 绑定D3渲染
  useEffect(() => {
    if (!svgRef.current) return;
    
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    
    if (riskData.length === 0) {
      // 显示空状态
      svg.append('text')
        .attr('x', width / 2)
        .attr('y', height / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', '#999')
        .text('执行降维后显示收敛曲线');
      return;
    }
    
    // 创建比例尺
    const xScale = d3.scaleLinear()
      .domain([0, riskData.length - 1])
      .range([0, innerWidth]);
    
    const yScale = d3.scaleLinear()
      .domain([0, d3.max(riskData, d => d.risk) * 1.1])
      .range([innerHeight, 0]);
    
    // 创建主group
    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);
    
    // 绘制网格线
    g.append('g')
      .attr('class', 'grid')
      .attr('opacity', 0.1)
      .call(d3.axisLeft(yScale)
        .tickSize(-innerWidth)
        .tickFormat('')
      );
    
    // 绘制坐标轴
    g.append('g')
      .attr('class', 'x-axis')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale).ticks(5).tickFormat(d => `${d}`));
    
    g.append('g')
      .attr('class', 'y-axis')
      .call(d3.axisLeft(yScale).ticks(5));
    
    // X轴标签
    g.append('text')
      .attr('x', innerWidth / 2)
      .attr('y', innerHeight + 35)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#666')
      .text('迭代次数');
    
    // Y轴标签
    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -innerHeight / 2)
      .attr('y', -45)
      .attr('text-anchor', 'middle')
      .attr('font-size', '12px')
      .attr('fill', '#666')
      .text('风险值');
    
    // 创建线条生成器
    const line = d3.line()
      .x(d => xScale(d.iteration))
      .y(d => yScale(d.risk))
      .curve(d3.curveMonotoneX);
    
    // 创建渐变
    const gradient = svg.append('defs')
      .append('linearGradient')
      .attr('id', 'riskGradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    
    gradient.append('stop')
      .attr('offset', '0%')
      .attr('stop-color', '#667eea')
      .attr('stop-opacity', 0.3);
    
    gradient.append('stop')
      .attr('offset', '100%')
      .attr('stop-color', '#667eea')
      .attr('stop-opacity', 0);
    
    // 绘制面积
    const area = d3.area()
      .x(d => xScale(d.iteration))
      .y0(innerHeight)
      .y1(d => yScale(d.risk))
      .curve(d3.curveMonotoneX);
    
    g.append('path')
      .datum(riskData)
      .attr('fill', 'url(#riskGradient)')
      .attr('d', area);
    
    // 绘制线条
    g.append('path')
      .datum(riskData)
      .attr('fill', 'none')
      .attr('stroke', '#667eea')
      .attr('stroke-width', 2.5)
      .attr('d', line);
    
    // 绘制终点标记
    const lastPoint = riskData[riskData.length - 1];
    g.append('circle')
      .attr('cx', xScale(lastPoint.iteration))
      .attr('cy', yScale(lastPoint.risk))
      .attr('r', 5)
      .attr('fill', '#667eea')
      .attr('stroke', 'white')
      .attr('stroke-width', 2);
    
    // 显示最终值
    g.append('text')
      .attr('x', xScale(lastPoint.iteration) - 10)
      .attr('y', yScale(lastPoint.risk) - 10)
      .attr('text-anchor', 'end')
      .attr('font-size', '11px')
      .attr('fill', '#667eea')
      .attr('font-weight', '600')
      .text(`最终: ${lastPoint.risk.toFixed(2)}`);
    
  }, [riskData, width, height, margin, innerWidth, innerHeight]);
  
  return (
    <div className="view-panel line-chart-view">
      <div className="view-panel-header">
        <h3>📈 收敛曲线</h3>
        {riskData.length > 0 && (
          <span className="status-item">{riskData.length} 次迭代</span>
        )}
      </div>
      <div className="view-panel-content" style={{ position: 'relative' }}>
        {isEmbedding && (
          <div className="loading-overlay">
            <div className="loading-spinner"></div>
          </div>
        )}
        <svg ref={svgRef} width={width} height={height}></svg>
      </div>
    </div>
  );
};

export default LineChartView;
