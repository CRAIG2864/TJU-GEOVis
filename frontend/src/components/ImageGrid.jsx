// 图像网格，展示具体样本
import React from 'react';

const ImageGrid = ({ data, selectedIds }) => {
    // 限制展示数量
    const displayIds = Array.from(selectedIds).slice(0, 20); // 最多看20个
    const items = data.filter(d => selectedIds.has(d.id)).slice(0, 20);

    if (items.length === 0) return null;

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(40px, 1fr))', gap: '4px', padding: '10px' }}>
            {items.map(item => (
                <div key={item.id} style={{ aspectRatio: '1/1', background: '#000', border: '1px solid #333', position: 'relative' }}>
                    {/* 模拟像素绘制 */}
                    <div style={{ 
                        width: '100%', height: '100%', 
                        display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)' 
                    }}>
                        {item.pixels.map((val, idx) => (
                            <div key={idx} style={{ backgroundColor: `rgb(${val},${val},${val})` }} />
                        ))}
                    </div>
                    {/* Tooltip hint */}
                    <div style={{ position: 'absolute', bottom: 0, right: 0, fontSize: '8px', background: 'rgba(0,0,0,0.7)', padding: '1px' }}>
                        {item.label}
                    </div>
                </div>
            ))}
        </div>
    );
};
export default ImageGrid;
