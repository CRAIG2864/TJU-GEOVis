/**
 * CurvaVis API 服务层
 * 封装所有后端API调用
 */

import axios from 'axios';

// 创建axios实例
const apiClient = axios.create({
  baseURL: '/api',
  timeout: 60000, // 降维可能需要较长时间
  headers: {
    'Content-Type': 'application/json'
  }
});

// 响应拦截器
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.detail || error.message || '请求失败';
    console.error('API Error:', message);
    return Promise.reject(new Error(message));
  }
);

/**
 * 接口1：获取数据集列表
 * GET /api/datasets
 */
export const getDatasets = async () => {
  return apiClient.get('/datasets');
};

/**
 * 接口2：加载数据并初始化
 * POST /api/load
 */
export const loadData = async (dataset, nSamples = 1000) => {
  return apiClient.post('/load', {
    dataset,
    n_samples: nSamples
  });
};

/**
 * 接口3：执行降维（核心接口）
 * POST /api/embed
 */
export const embed = async (params, goalRegion = null) => {
  return apiClient.post('/embed', {
    params: {
      tau: params.tau,
      lambda: params.lambda,
      n_iterations: params.nIterations
    },
    goal_region: goalRegion
  });
};

/**
 * 接口4：获取信息矩阵（用于热力图）
 * GET /api/info_matrix
 */
export const getInfoMatrix = async () => {
  return apiClient.get('/info_matrix');
};

/**
 * 接口5：设置目标区域
 * POST /api/set_goal
 */
export const setGoal = async (selectedIndices, goalType) => {
  return apiClient.post('/set_goal', {
    selected_indices: selectedIndices,
    goal_type: goalType
  });
};

/**
 * 接口6：获取探索方向（用于箭头可视化）
 * GET /api/exploration_directions
 */
export const getExplorationDirections = async (nArrows = 50) => {
  return apiClient.get('/exploration_directions', {
    params: { n_arrows: nArrows }
  });
};

export default apiClient;
