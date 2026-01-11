/**
 * CurvaVis 全局状态管理
 * 使用 Zustand 进行状态管理，支持多视图联动
 */

import { create } from 'zustand';
import * as api from '../services/api';

const useStore = create((set, get) => ({
  // ===== 数据层 =====
  embedding: [],         // 当前嵌入坐标 [[x1,y1], [x2,y2], ...]
  labels: [],            // 类别标签 [0, 1, 3, 5, ...]
  labelNames: [],        // 类别名称 ["0", "1", ..., "9"]
  uncertainties: [],     // 不确定性（点大小）
  confidences: [],       // 置信度（点透明度）
  
  // ===== 数据集信息 =====
  datasets: [],          // 可用数据集列表
  currentDataset: null,  // 当前选中的数据集
  nPoints: 0,            // 数据点数量
  nFeatures: 0,          // 特征维度
  
  // ===== 选择层 =====
  selectedIndices: new Set(),  // 当前选中的点
  hoveredIndex: null,          // 悬停的点
  
  // ===== 参数层 =====
  params: {
    tau: 0.5,            // 目标注入强度 τ，范围 [0, 2]
    lambda: 1.0,         // 历史几何缩放 λ，范围 [0, 5]
    nIterations: 100     // 迭代次数
  },
  
  // ===== 历史层 =====
  iterationHistory: {
    risk: [],            // 每次迭代的风险值
    eigenvalues: []      // 每次迭代的特征值
  },
  currentIteration: -1,  // -1表示最终结果，>=0表示回放到第几步
  
  // ===== 目标层 =====
  goalRegion: {
    indices: [],         // 选中的点索引
    type: null           // "separate" 或 "merge"
  },
  goalEllipse: null,     // { center: [x,y], radii: [a,b], rotation: deg }
  
  // ===== 热力图层 =====
  infoMatrix: null,      // n×n矩阵
  rowOrder: [],          // 聚类排序后的行顺序
  clusterBoundaries: [], // 聚类边界位置
  
  // ===== 加载状态 =====
  isLoading: false,
  isEmbedding: false,
  error: null,

  // ===== Actions =====
  
  // 设置加载状态
  setLoading: (loading) => set({ isLoading: loading }),
  setEmbedding: (embedding) => set({ isEmbedding: embedding }),
  setError: (error) => set({ error }),
  
  // 更新参数
  setParams: (newParams) => set((state) => ({
    params: { ...state.params, ...newParams }
  })),
  
  // 更新选中的点
  setSelectedIndices: (indices) => set({ 
    selectedIndices: indices instanceof Set ? indices : new Set(indices) 
  }),
  
  // 更新悬停的点
  setHoveredIndex: (index) => set({ hoveredIndex: index }),
  
  // 清空选择
  clearSelection: () => set({ selectedIndices: new Set(), hoveredIndex: null }),
  
  // 获取数据集列表
  fetchDatasets: async () => {
    try {
      const data = await api.getDatasets();
      set({ datasets: data.datasets });
    } catch (error) {
      set({ error: error.message });
    }
  },
  
  // 加载数据集
  loadDataset: async (datasetName, nSamples = 1000) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.loadData(datasetName, nSamples);
      set({
        currentDataset: datasetName,
        labels: data.labels,
        labelNames: data.label_names,
        nPoints: data.n_points,
        nFeatures: data.n_features,
        isLoading: false,
        // 清空之前的嵌入结果
        embedding: [],
        iterationHistory: { risk: [], eigenvalues: [] }
      });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
  
  // 执行降维
  runEmbedding: async (goalRegion = null) => {
    const { params } = get();
    set({ isEmbedding: true, error: null });
    try {
      const data = await api.embed(params, goalRegion);
      set({
        embedding: data.embedding,
        uncertainties: data.uncertainties,
        confidences: data.confidences,
        iterationHistory: data.iteration_history,
        isEmbedding: false
      });
      return data;
    } catch (error) {
      set({ error: error.message, isEmbedding: false });
      throw error;
    }
  },
  
  // 设置目标区域
  setGoalRegion: async (indices, goalType) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.setGoal(indices, goalType);
      set({
        goalRegion: { indices, type: goalType },
        goalEllipse: data.goal_ellipse,
        isLoading: false
      });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
  
  // 清除目标区域
  clearGoalRegion: () => set({
    goalRegion: { indices: [], type: null },
    goalEllipse: null
  }),
  
  // 获取信息矩阵
  fetchInfoMatrix: async () => {
    try {
      const data = await api.getInfoMatrix();
      set({
        infoMatrix: data.matrix,
        rowOrder: data.row_order,
        clusterBoundaries: data.cluster_boundaries
      });
      return data;
    } catch (error) {
      set({ error: error.message });
      throw error;
    }
  },
  
  // 设置当前迭代步（用于回放）
  setCurrentIteration: (iteration) => set({ currentIteration: iteration })
}));

export default useStore;
