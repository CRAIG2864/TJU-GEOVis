import React, { useEffect, useRef, useMemo, useState } from 'react';
import * as d3 from 'd3';

const ScatterPlot = ({ data, selectedIds, onSelectionChange, colorScale }) => {
  const svgRef = useRef(null);
  const brushRef = useRef(null);
  
  // 尺寸自适应
  const [dims, setDims] = useState({ width: 0, height: 0 });
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver(entries => {
      for (let entry of entries) {
        setDims({
          width: entry.contentRect.width,
          height: entry.contentRect.height
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // 渲染逻辑
  useEffect(() => {
    if (!data || !data.length || dims.width === 0) return;

    const { width, height } = dims;
    const margin = { top: 20, right: 20, bottom: 20, left: 20 };
    
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // 清空重绘
    
    // 1. Scales
    const xExtent = d3.extent(data, d => d.x);
    const yExtent = d3.extent(data, d => d.y);
    // 加一点内边距
    const padX = (xExtent[1] - xExtent[0]) * 0.05;
    const padY = (yExtent[1] - yExtent[0]) * 0.05;

    const xScale = d3.scaleLinear()
      .domain([xExtent[0] - padX, xExtent[1] + padX])
      .range([margin.left, width - margin.right]);

    const yScale = d3.scaleLinear()
      .domain([yExtent[0] - padY, yExtent[1] + padY])
      .range([height - margin.bottom, margin.top]);

    // 2. Rendering Points
    // 使用 Canvas 可能性能更好，但由题目要求 D3，SVG 对于 2000 个点还可以
    const g = svg.append("g");
    
    // 渲染顺序：未选中的在下，选中的在上
    const isSelectionActive = selectedIds.size > 0;
    
    // 小技巧：将选中的点排到数组末尾
    const sortedData = [...data].sort((a, b) => {
        const aSel = selectedIds.has(a.id) ? 1 : 0;
        const bSel = selectedIds.has(b.id) ? 1 : 0;
        return aSel - bSel;
    });

    g.selectAll("circle")
      .data(sortedData)
      .join("circle")
      .attr("cx", d => xScale(d.x))
      .attr("cy", d => yScale(d.y))
      .attr("r", d => selectedIds.has(d.id) ? 4 : 2.5)
      .attr("fill", d => colorScale(d.label))
      .attr("fill-opacity", d => {
          if (!isSelectionActive) return 0.7;
          return selectedIds.has(d.id) ? 1 : 0.1; // 未选中变淡
      })
      .attr("stroke", d => selectedIds.has(d.id) ? "#fff" : "none")
      .attr("stroke-width", 1.5);

    // 3. Brush
    const brush = d3.brush()
      .extent([[margin.left, margin.top], [width - margin.right, height - margin.bottom]])
      .on("end", (event) => {
          if (!event.selection) {
              // 点击空白处，如果不是 shiftKey (D3 brush 默认并没有 shift 处理，需自行判断或全部重置)
              // 这里简化：点击空白清空
              if (event.sourceEvent && !event.sourceEvent.shiftKey) {
                 onSelectionChange(new Set());
              }
              return;
          }
          
          const [[x0, y0], [x1, y1]] = event.selection;
          const newSelected = new Set(selectedIds); // 如果支持 shift 可累加
          
          // 在这次更严格，只支持单次框选替换，简化逻辑
          const selected = new Set();
          data.forEach(d => {
              const px = xScale(d.x);
              const py = yScale(d.y);
              if (px >= x0 && px <= x1 && py >= y0 && py <= y1) {
                  selected.add(d.id);
              }
          });
          
          onSelectionChange(selected);
          
          // 清除选框，只留高亮效果
          svg.select(".brush").call(brush.move, null);
      });

    svg.append("g")
       .attr("class", "brush")
       .call(brush);

    // 4. Axis labels (Optional)
    svg.append("text")
       .attr("x", width - margin.right)
       .attr("y", height - 5)
       .attr("text-anchor", "end")
       .attr("fill", "#666")
       .style("font-size", "10px")
       .text("UMAP Dimension 1");

  }, [data, dims, selectedIds]); 

  return (
    <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
      <svg ref={svgRef} width={dims.width} height={dims.height} style={{ display: 'block' }} />
    </div>
  );
};

export default ScatterPlot;
