import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const ParallelCoords = ({ data, selectedIds, dimensions, colorScale }) => {
    const svgRef = useRef(null);
    const containerRef = useRef(null);
    const [dims, setDims] = useState({ w: 0, h: 0 });

    useEffect(() => {
        if(!containerRef.current) return;
        const ro = new ResizeObserver(entries => {
            setDims({ w: entries[0].contentRect.width, h: entries[0].contentRect.height });
        });
        ro.observe(containerRef.current);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        if(!data || !dimensions || dims.w === 0) return;
        
        // 1. Data Prep
        // 只展示选中数据，或者如果没选中，展示随机采样的全局数据(背景)
        const isSelection = selectedIds.size > 0;
        
        let renderData = [];
        if (isSelection) {
            // 选中模式：只渲染选中点
            // 为了避免线太多，如果选中超过500个，随机采样
            const selectedData = data.filter(d => selectedIds.has(d.id));
            renderData = selectedData.length > 500 ? d3.shuffle(selectedData).slice(0, 500) : selectedData;
        } else {
            // 全局模式：随机采样 200 个用作背景
            renderData = d3.shuffle([...data]).slice(0, 200);
        }

        const margin = { top: 30, right: 10, bottom: 20, left: 10 };
        const width = dims.w - margin.left - margin.right;
        const height = dims.h - margin.top - margin.bottom;

        const svg = d3.select(svgRef.current);
        svg.selectAll("*").remove();

        const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

        // 2. Scales
        // 对于平行坐标，每个维度需要独立的 Y 轴 Scale
        const yScales = {};
        dimensions.forEach(dim => {
            // 计算全局范围，保持轴稳定
            const extent = d3.extent(data, d => d.features[dim]);
            yScales[dim] = d3.scaleLinear().domain([0, 1]).range([height, 0]); // 特征已归一化到 0-1
        });

        const xScale = d3.scalePoint()
            .domain(dimensions.map(String)) // 0, 1, 2... 15
            .range([0, width])
            .padding(1);

        // 3. Draw Lines
        const line = d => d3.line()(dimensions.map(p => [xScale(String(p)), yScales[p](d.features[p])]));

        g.selectAll("path")
         .data(renderData)
         .join("path")
         .attr("d", line)
         .attr("fill", "none")
         .attr("stroke", d => colorScale(d.label))
         .attr("stroke-width", 1)
         .attr("stroke-opacity", isSelection ? 0.6 : 0.3);

        // 4. Draw Axes
        const axis = d3.axisLeft().ticks(0).tickSize(0); // 简化轴，不显示数字，因为是概览
        
        dimensions.forEach(dim => {
            const axisG = g.append("g")
                .attr("transform", `translate(${xScale(String(dim))},0)`)
                .call(d3.axisLeft(yScales[dim]).ticks(3)); // 简单的刻度
            
            // 轴标签
            axisG.append("text")
                .attr("y", -10)
                .style("text-anchor", "middle")
                .style("fill", "#9aa0a6")
                .style("font-size", "9px")
                .text(`F${dim}`);
                
            // 样式调整
            axisG.selectAll(".domain").attr("stroke", "#444");
            axisG.selectAll(".tick line").attr("stroke", "#444");
            axisG.selectAll("text").attr("fill", "#888");
        });

    }, [data, selectedIds, dimensions, dims]);

    return (
        <div ref={containerRef} style={{width:'100%', height:'100%'}}>
            <svg ref={svgRef} width={dims.w} height={dims.h} style={{display:'block'}} />
        </div>
    );
};
export default ParallelCoords;
