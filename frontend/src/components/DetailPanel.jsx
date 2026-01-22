// 详情面板：展示选中图片的平均形态和统计
import React from 'react';

const DetailPanel = ({ data, selectedIds }) => {
    if (selectedIds.size === 0) {
        return (
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100%', color:'#555', fontSize:'12px', textAlign:'center' }}>
                <p>Select points in the scatterplot<br/>to inspect details</p>
            </div>
        );
    }
    
    const selectedData = data.filter(d => selectedIds.has(d.id));
    const count = selectedData.length;
    
    // 计算主要类别占比
    const counts = {};
    selectedData.forEach(d => {
        counts[d.labelName] = (counts[d.labelName] || 0) + 1;
    });
    // 排序
    const sortedCounts = Object.entries(counts).sort((a,b) => b[1] - a[1]);
    const topClass = sortedCounts[0];

    return (
        <div style={{ padding: '15px', color: '#e0e0e0', fontSize: '13px' }}>
            <div style={{ marginBottom: '15px' }}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--accent)' }}>{count}</div>
                <div style={{ color: '#888', textTransform: 'uppercase', fontSize: '10px' }}>Points Selected</div>
            </div>

            <div style={{ marginBottom: '15px' }}>
                <div style={{ fontWeight: '600', marginBottom: '8px' }}>Dominant Class</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#25282a', padding: '8px', borderRadius: '4px' }}>
                    <span>{topClass[0]}</span>
                    <span style={{ fontWeight: 'bold' }}>{((topClass[1]/count)*100).toFixed(1)}%</span>
                </div>
            </div>

            <div>
                <div style={{ fontWeight: '600', marginBottom: '8px' }}>Composition</div>
                {sortedCounts.slice(0, 5).map(([name, val]) => (
                    <div key={name} style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
                        <div style={{ width: '80px', overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis', opacity:0.8 }}>{name}</div>
                        <div style={{ flex: 1, height: '4px', background: '#333', borderRadius: '2px', marginRight: '8px' }}>
                            <div style={{ width: `${(val/count)*100}%`, height: '100%', background: 'var(--accent)', borderRadius: '2px' }}></div>
                        </div>
                        <div style={{ fontSize: '11px', width: '30px', textAlign: 'right', color:'#888' }}>{val}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default DetailPanel;
