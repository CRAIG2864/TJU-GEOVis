# 目标曲率注入的几何最优选题：从路径能量到稳定自然梯度的完整方法稿（合稿版）

## 摘要

本文研究一种交互式问答（interactive querying）场景：系统在每轮从候选问题集合中选择一个问题并观察回答，以尽快识别潜在真实状态。我们将系统对潜在状态的信念限制在一个可计算的指数族中，并把“历史问答路径”写成一个可微的能量型函数（energy functional）。该能量的二阶结构诱导了参数空间的几何（metric），从而把“问什么”转化为“在给定几何下，哪一个问题能带来最大的局部风险下降”。进一步地，仅依赖不确定性收缩的选题往往缺乏明确的终点方向；为此我们提出一种**目标曲率注入**机制：通过构造一组与目标相关的“meeting 参数点”并计算其协方差，将目标信息以**精度矩阵（curvature / precision）**的形式注入到白化算子与预条件器中，从而改变风险收缩的方向结构。最后，为保证长时程稳定性，我们引入**谱饱和（spectral saturation）**将经验二阶累积限制为有界谱的对称正定预条件器，并给出实现友好的安全步长选择。本文提供符号闭合的完整推导、可复现的目标构建器设计、以及与互信息主动学习、贝叶斯实验设计、信息比率策略与自然梯度/协方差自适应方法的明确比较。

---

## 1. 问题定义与符号（Problem Statement & Notation）

### 1.1 潜在状态、问题与回答通道

* 潜在真实状态为离散随机变量
  [
  T \in \mathcal T,\quad |\mathcal T|<\infty.
  ]
* 每轮可选问题（query）来自集合 (\mathcal Q)，记 (q\in\mathcal Q)。
* 回答（answer）来自字母表 (\mathcal A)，记 (a\in\mathcal A)。
* 已知回答生成通道（observation channel）：对每个 (q\in\mathcal Q)，给定真实状态 (T) 时回答分布为
  [
  Q_q(a\mid T),\quad a\in\mathcal A,,T\in\mathcal T.
  ]
  该通道在运行时可评估（可计算概率或未归一化打分并可归一化）。

系统在第 (t) 轮选择问题 (q_t)，观察到回答 (a_t)，并据此更新自身对 (T) 的信念。

### 1.2 参数化信念：指数族表示

系统维护对 (T) 的信念分布 (b_t(T))。为得到可控、可微且可扩展的在线更新，我们将信念限制在一个指数族（exponential family）中，用自然参数 (\eta\in\mathbb R^d) 表示：
[
b_\eta(T) ;=; \exp!\big(\eta^\top c(T)-\psi(\eta)\big),
]
其中

* (c(T)\in\mathbb R^d) 为充分统计量（sufficient statistics）；
* (\psi(\eta)=\log\sum_{T\in\mathcal T}\exp(\eta^\top c(T))) 为对数配分函数（log-partition）；
* (d) 为参数维度。

第 (t) 轮时系统处于 (\eta_t)，对应信念 (b_{\eta_t})。

在信念 (b_\eta) 下，若选择问题 (q)，则**预测回答分布**为（对潜在状态边缘化）：
[
p(a\mid q,\eta);:=;\sum_{T\in\mathcal T} b_\eta(T),Q_q(a\mid T).
]

### 1.3 score、Fisher 信息与累计精度矩阵

对任意问题 (q) 与回答 (a)，定义对数预测概率的梯度（score）：
[
u_{q,a}(\eta);:=;\nabla_\eta \log p(a\mid q,\eta)\in\mathbb R^d.
]

定义单题（single-query）Fisher 信息矩阵：
[
I(q,\eta);:=;\mathbb E_{a\sim p(\cdot\mid q,\eta)}!\left[u_{q,a}(\eta)u_{q,a}(\eta)^\top\right]\in\mathbb R^{d\times d}.
]

我们维护一个累计精度矩阵 (J_t\succ 0) 来近似局部统计精度（precision），典型的递推形式是
[
J_{t+1};=;J_t + I(q_t,\eta_t),
\quad J_0\succ 0.
]
(J_t^{-1}) 可被解释为（局部、近似）协方差矩阵。

### 1.4 线性代数记号

* 对称正定矩阵 (M\succ 0) 诱导的平方范数：
  [
  |x|_M^2 := x^\top M x,\quad x\in\mathbb R^d.
  ]
* (\mathrm{tr}(\cdot)) 为迹（trace）。
* (A\preceq B) 表示 (B-A) 半正定。
* (I_d) 为 (d) 维单位矩阵。
* (\lambda_{\max}(M)) 为矩阵最大特征值。

---

## 2. 从能量函数到几何：风险代理与选题准则（Energy → Geometry → Risk Proxy → Derivation）

### 2.1 路径能量函数（path energy functional）

给定初始先验信念 (b_0(T))（对应某个 (\eta_0) 或直接给定分布），以及到第 (t) 轮为止的实际问答路径
[
\mathcal D_t := {(q_i,a_i)}*{i=1}^t,
]
我们定义一个关于参数 (\eta) 的能量函数
[
\mathcal F_t(\eta)
:= D*{\mathrm{KL}}!\big(b_\eta ,|, b_0\big)
;-;\sum_{i=1}^t \omega_i;\mathbb E_{T\sim b_\eta}!\left[\log Q_{q_i}(a_i\mid T)\right],
\tag{1}
]
其中 (\omega_i\ge 0) 为样本权重（例如时间衰减、重要性权重或温度系数）。

解释：

* (D_{\mathrm{KL}}(b_\eta|b_0)) 把参数拉回先验（正则项）。
* 第二项鼓励参数化信念能够解释已观测到的回答路径（通过对 (T) 的信念期望来汇总通道似然）。

该定义在运行时不依赖真实状态 (T^\star)，只依赖先验、通道 (Q_q) 与已观测路径。

### 2.2 二阶几何：由 Hessian 诱导的局部度量

定义能量的 Hessian：
[
g_t(\eta);:=;\nabla_\eta^2 \mathcal F_t(\eta)\in\mathbb R^{d\times d}.
\tag{2}
]
在 (\eta) 的局部邻域中，(g_t(\eta)) 充当参数空间的度量张量（metric tensor）：它描述不同方向上的“刚度/曲率”，因此可用于定义“在该几何下的误差大小”。

实践中，我们往往在当前点 (\eta_t) 使用 (g_t(\eta_t)) 作为局部几何。

### 2.3 可计算的二阶近似：score 外积与经验累积

直接计算（2）通常昂贵。常用策略是用 Gauss–Newton / Fisher 型外积近似，把二阶信息写成一阶梯度的外积累积。

定义第 (i) 轮对参数的“数据项损失”（仅表示对 (\eta) 的函数）：
[
\ell_i(\eta) := -\omega_i,\mathbb E_{T\sim b_\eta}!\left[\log Q_{q_i}(a_i\mid T)\right],
]
并记其梯度
[
s_i(\eta):=\nabla_\eta \ell_i(\eta)\in\mathbb R^d.
]

在 (\eta_t) 附近，用外积累积近似部分二阶结构：
[
B_t^{\mathrm{raw}} := \sum_{i=1}^t s_i(\eta_t),s_i(\eta_t)^\top \succeq 0.
\tag{3}
]
随后引入基准正定矩阵 (G_0\succ 0) 以及缩放系数 (\lambda>0)，构造一个“历史诱导”的对称正定预条件器（preconditioner）：
[
G_t := G_0 + \lambda B_t,
\tag{4}
]
其中 (B_t) 是对 (B_t^{\mathrm{raw}}) 进行谱饱和后的结果（见第 5 节）。

强调：此处 (G_t) 的角色是**数值稳定的几何/预条件器**。它不要求严格等于某个势函数的 Hessian；只要对称正定且可控即可。

### 2.4 几何风险与一步风险下降：得到白化 score 准则

设存在某个“真实参数” (\eta^\star)（可被理解为真实状态 (T^\star) 在指数族内的最佳投影对应的参数；理论分析中允许使用该概念，但运行时不可用）。定义在几何 (G_t) 下的参数误差平方：
[
|\eta-\eta^\star|_{G_t}^2 := (\eta-\eta^\star)^\top G_t(\eta-\eta^\star).
]

我们关心：选择某个候选问题 (q) 并观测随机回答 (a\sim p(\cdot\mid q,\eta_t)) 后，参数更新将导致该误差如何变化。

采用标准的局部线性化与精度白化思想：对某个回答 (a)，用“白化后的 score”近似一步参数变化
[
\eta_{t+1}^{(q,a)} \approx \eta_t + J_t^{-1} u_{q,a}(\eta_t).
\tag{5}
]
这可以被视为“用精度矩阵 (J_t) 对梯度进行预条件”的一阶更新原型；当 (J_t) 近似后验曲率时，（5）对应一种近似牛顿/自然梯度形式的增量。

将（5）代入几何误差并对 (a) 取期望，可以得到候选问题 (q) 的**一阶风险下降代理**（忽略与 (\eta^\star) 相关的高阶项后）与如下量成正比：
[
S_t(q)
:= \mathbb E_{a\sim p(\cdot\mid q,\eta_t)}
\left[\left|J_t^{-1}u_{q,a}(\eta_t)\right|_{G_t}^2\right].
\tag{6}
]

（6）可等价写为迹形式，便于实现：
[
S_t(q)=\mathrm{tr}!\left(G_t,J_t^{-1},I(q,\eta_t),J_t^{-1}\right).
\tag{7}
]

因此，一个可解释且完全 non-oracle 的最优选题规则是
[
q_t \in \arg\max_{q\in\mathcal Q} S_t(q).
\tag{8}
]

直观解释：

* (I(q,\eta_t)) 代表“问题 (q) 在当前信念下可能提供的信息方向”；
* 左右乘 (J_t^{-1}) 表示对“已学习得很硬”的方向做白化抑制（避免冗余）；
* 前乘 (G_t) 表示不同方向上的代价/严重度权重（cost geometry）。

---

## 3. 目标曲率注入：Goal Constructor（核心组件）

### 3.1 为什么仅压缩不确定性不够

规则（8）优化的是总体不确定性收缩，但并不显式表达“系统应尽快进入哪些终点盆地/可行决策区域”。在早期（非渐近邻域），“只让协方差变小”可能把预算消耗在对最终决策不关键的方向上。

关键思路：把目标信息以**二阶曲率**形式注入到几何里，而不是在打分层面额外拼接“朝目标漂移”的一阶项。原因见第 4 节：一阶漂移项在模型自洽且局部近似时会退化。

### 3.2 目标构建器需要输出什么

在第 (t) 轮，我们要求一个可复现的构建器输出以下对象：

1. 目标集合 (\mathcal H_t)（有限集合或可采样集合）；
2. 对每个目标 (G\in\mathcal H_t)，给出一个 meeting 参数点 (\eta_t^{\mathrm{meet}}(G)\in\mathbb R^d)；
3. 对 (\mathcal H_t) 上的权重分布 (w_t(G))（概率分布，且需防止过度塌缩）。

由此定义 meeting 点的加权均值与协方差：
[
\mu_t^{\mathrm{meet}}:=\mathbb E_{G\sim w_t}!\left[\eta_t^{\mathrm{meet}}(G)\right],\qquad
\Sigma_t^{\mathrm{meet}}:=\mathrm{Cov}_{G\sim w_t}!\left(\eta_t^{\mathrm{meet}}(G)\right).
\tag{9}
]

然后构造目标精度矩阵（目标曲率）：
[
J_{\mathrm{prior},t}:=\left(\Sigma_t^{\mathrm{meet}}+\varepsilon I_d\right)^{-1}\succ 0,
\quad \varepsilon>0.
\tag{10}
]
(\varepsilon) 用于数值稳定与避免不可逆。

### 3.3 目标势能与增强几何（curvature injection）

我们定义一个显式可控方向结构的二次目标势能：
[
U_t(\eta):=\frac12(\eta-\mu_t^{\mathrm{meet}})^\top J_{\mathrm{prior},t}(\eta-\mu_t^{\mathrm{meet}}).
\tag{11}
]

并将其注入能量函数，得到增强能量：
[
\mathcal F_t^{\mathrm{aug}}(\eta):=\mathcal F_t(\eta)+\tau,U_t(\eta),
\quad \tau\ge 0.
\tag{12}
]

由（11）可知其 Hessian 为常矩阵 (J_{\mathrm{prior},t})，因此增强能量的二阶结构为
[
\nabla_\eta^2\mathcal F_t^{\mathrm{aug}}(\eta)
=\nabla_\eta^2\mathcal F_t(\eta)+\tau J_{\mathrm{prior},t}.
\tag{13}
]

在实现中，我们将“统计精度矩阵”与“几何预条件器”都做同样的曲率注入：
[
J_t^{\mathrm{aug}}:=J_t+\tau J_{\mathrm{prior},t},\qquad
G_t^{\mathrm{aug}}:=G_t+\tau J_{\mathrm{prior},t}.
\tag{14}
]

于是，选题准则（6）推广为
[
S_t(q)
:=\mathbb E_{a\sim p(\cdot\mid q,\eta_t)}
\left[\left|(J_t^{\mathrm{aug}})^{-1}u_{q,a}(\eta_t)\right|_{G_t^{\mathrm{aug}}}^2\right]
=\mathrm{tr}!\left(G_t^{\mathrm{aug}}(J_t^{\mathrm{aug}})^{-1}I(q,\eta_t)(J_t^{\mathrm{aug}})^{-1}\right).
\tag{15}
]

**重要说明（为何不用“散度期望”直接做势能）**：若定义 (U_t(\eta)=\mathbb E_{G}[D(\eta\mid \eta_t^{\mathrm{meet}}(G))]) 且 (D) 是典型的 Bregman/canonical divergence，则 (\nabla_\eta^2 D(\eta\mid \eta')) 常与中心 (\eta') 无关，从而 (\nabla^2 U_t) 退化为与 meeting 集合方向结构无关的“整体缩放”。二次势能（11）则能把 meeting 分布的协方差结构明确写入曲率。

---

### 3.4 Goal Constructor I：决策对齐的 meeting 点（M-projection + 可解性 + 防塌缩权重）

#### 3.4.1 从目标/决策定义目标分布 (p_G)

令目标 (G) 表示某个候选决策或终点配置（例如治疗方案、动作选择、分类输出等）。假设存在一个可评估的奖励/效用函数
[
R(G,T)\in\mathbb R,
]
表示在真实状态为 (T) 时选择目标 (G) 的偏好。

定义目标分布（goal-induced distribution）：
[
p_G(T)\propto \exp!\big(\beta,R(G,T)\big),\quad \beta>0,
\tag{16}
]
其中 (\beta) 控制目标偏好强度（可固定为 1，或通过对 (R) 做尺度归一化后再固定，避免引入额外超参）。

#### 3.4.2 meeting 点：将 (p_G) 投影到指数族（M-projection）

定义 meeting 参数点为如下优化问题的解：
[
\eta_t^{\mathrm{meet}}(G)
:=\arg\min_{\eta\in\mathbb R^d} D_{\mathrm{KL}}!\left(b_\eta ,|, p_G\right).
\tag{17}
]

这是一个“从指数族到目标分布”的**M-projection**（最小化 (D_{\mathrm{KL}}(b_\eta|p_G))）。在指数族中，该问题常具有良好的凸性结构，并带来矩匹配性质（见下）。

#### 3.4.3 可解性假设（避免无解/发散）

为保证（17）存在有限解，我们显式采用如下假设：

**假设 1（矩可达性 / solvability）**
设指数族充分统计 (c(T)) 的可达矩集合为
[
\mathcal M:=\left{\mathbb E_{b_\eta}[c(T)] : \eta\in\mathbb R^d\right}.
]
要求目标分布 (p_G) 的矩 (\mathbb E_{p_G}[c(T)]) 位于 (\mathcal M) 的相对内部（或至少位于其闭包且最优解有限）。在离散有限 (\mathcal T) 的常见情形下，这一条件可通过检查目标矩是否落在凸包内部来近似验证。

在该假设下，M-projection 具有标准的矩匹配结论：

**命题 1（M-projection 的矩匹配刻画）**
若（17）存在最优解 (\eta^\star)，则
[
\mathbb E_{b_{\eta^\star}}[c(T)] = \mathbb E_{p_G}[c(T)].
\tag{18}
]

#### 3.4.4 权重分布 (w_t(G))：熵正则 softmax 防止塌缩

我们需要一个对 (\mathcal H_t) 上目标的权重分布 (w_t(G))。令 (s_t(G)) 为一个可计算的目标评分（例如当前信念下的期望奖励、或与当前状态的一致性分数）：
[
s_t(G)\in\mathbb R.
]

为避免 (w_t) 过早塌缩（只押注单一目标导致回音室风险），采用熵正则化：
[
w_t ;=;\arg\max_{w\in\Delta(\mathcal H_t)}
\left{\sum_{G\in\mathcal H_t}w(G)s_t(G)+\lambda_H H(w)\right},
\quad
H(w):=-\sum_{G}w(G)\log w(G),
\tag{19}
]
其中 (\Delta(\mathcal H_t)) 为概率单纯形，(\lambda_H>0) 为熵权重。

（19）的闭式解为 softmax：
[
w_t(G)=\frac{\exp(s_t(G)/\lambda_H)}{\sum_{G'}\exp(s_t(G')/\lambda_H)}.
\tag{20}
]

并可给出显式下界（可用于“可辩护性”说明）：

**引理 1（熵正则抑制塌缩）**
令 (\Delta_s:=\max_G s_t(G)-\min_G s_t(G))。则

1. 熵下界：
   [
   H(w_t)\ge \log|\mathcal H_t|-\frac{\Delta_s}{\lambda_H}.
   \tag{21}
   ]
2. 最小权重下界：对任意 (G\in\mathcal H_t),
   [
   w_t(G)\ge \frac{1}{|\mathcal H_t|}\exp!\left(-\frac{\Delta_s}{\lambda_H}\right).
   \tag{22}
   ]

为了减少拍脑袋调参，可用“目标熵下限”设定 (\lambda_H)：给定期望的最小熵 (H_{\min}\in(0,\log|\mathcal H_t|))，取
[
\lambda_H \ge \frac{\Delta_s}{\log|\mathcal H_t|-H_{\min}}.
\tag{23}
]

---

### 3.5 Goal Constructor II：能量一致的 meeting 点采样（level-set + (\chi^2) 标定 + 可复现采样）

Goal Constructor I 依赖显式目标 (R(G,T))。当目标难以显式给定，或希望得到“与当前能量景观一致的一组终点候选”时，可使用能量一致构造。

#### 3.5.1 plausible 区域与截断温度化分布

定义能量一致的 level-set 区域
[
\mathcal P_t(\epsilon):=\left{\eta:\ \mathcal F_t(\eta)\le \mathcal F_t(\eta_t)+\epsilon\right},
\quad \epsilon>0,
\tag{24}
]
并在其上定义截断的温度化分布
[
\pi_t(\eta)\propto \exp!\big(-\mathcal F_t(\eta)\big)\cdot \mathbf 1{\eta\in\mathcal P_t(\epsilon)}.
\tag{25}
]
然后从 (\pi_t) 采样得到 ({\eta_t^{\mathrm{meet}}(k)}_{k=1}^K)，并将其视作“meeting 点样本”，用经验均值与协方差近似（9），从而得到（10）。

#### 3.5.2 (\epsilon) 的原则化选择：(\chi^2) 标定

在 (\eta_t) 附近做局部二次近似：
[
\mathcal F_t(\eta)\approx \mathcal F_t(\eta_t)+\frac12(\eta-\eta_t)^\top J_t(\eta-\eta_t).
\tag{26}
]
则区域（24）近似等价于椭球
[
(\eta-\eta_t)^\top J_t(\eta-\eta_t)\le 2\epsilon.
\tag{27}
]
在局部渐近正态近似下，二次型 ((\eta-\eta_t)^\top J_t(\eta-\eta_t)) 近似服从 (\chi^2_d)。因此可用覆盖水平 (\alpha\in(0,1)) 设定
[
2\epsilon := \chi^2_{d,,1-\alpha},
\tag{28}
]
其中 (\chi^2_{d,,1-\alpha}) 为自由度 (d) 的 ((1-\alpha)) 分位数。该选择应表述为：在局部二次近似成立时的校准原则。

#### 3.5.3 采样器与可复现性要求

可选采样器包括（需在实现中固定并报告）：

* 基于 Laplace 近似的高斯采样并截断到（27）；
* 随机梯度朗之万动力学（SGLD）并加截断；
* 多链 Metropolis-Hastings 在（25）上采样。

典型样本预算 (K) 可取 (16)–(64)，并在实验中报告 (K) 的敏感性与计算开销。

#### 3.5.4 多样性控制

为避免样本高度相关，可采用：

* 多链初始化；
* thinning（间隔取样）；
* 在 (|\cdot|_{J_t}) 范数下的最小距离筛选（丢弃过近样本）。

---

## 4. 为什么不用“一阶朝目标漂移”：局部退化与曲率注入的必要性（TCP → Degeneracy → Curvature）

许多直觉性的目标导向做法会尝试在更新或打分中加入一个“一阶漂移对齐项”，使更新方向朝 (\eta_t^{\mathrm{meet}}-\eta_t) 靠拢。下面给出该类一阶漂移在局部近似下的退化原因。

**命题 2（模型自洽下 score 的零均值）**
固定 (t) 与候选问题 (q)。若回答 (a) 按当前模型的预测分布采样，即 (a\sim p(\cdot\mid q,\eta_t))，则
[
\mathbb E_{a\sim p(\cdot\mid q,\eta_t)}!\left[u_{q,a}(\eta_t)\right]=0.
\tag{29}
]
证明：(\mathbb E[\nabla \log p]=\nabla \int p = 0)。

若进一步采用线性化更新（5），则对任意固定向量 (v\in\mathbb R^d) 有
[
\mathbb E_a!\left[\langle \eta_{t+1}^{(q,a)}-\eta_t,\ v\rangle\right]
\approx
\left\langle J_t^{-1},\mathbb E_a[u_{q,a}(\eta_t)],\ v\right\rangle
=0.
\tag{30}
]

含义：在“模型自洽 + 局部线性化 + 期望分布与求梯度的参数一致”的典型条件下，**任何仅依赖 score 的一阶漂移对齐项在期望上趋于退化**。它可能在模型错配或强非线性投影阶段不严格为零，但可控性与稳定性更差。

因此本文将目标信息注入到**二阶曲率**（即 (J_{\mathrm{prior},t})）中，使其作用于风险收缩率（第二阶量），避免依赖易退化的一阶漂移。

---

## 5. 谱饱和与稳定更新：对称正定预条件器视角（Spectral Saturation & Stability）

### 5.1 谱饱和：限制经验二阶累积的最大刚度

由（3）得到 (B_t^{\mathrm{raw}}\succeq 0)，对其做特征分解
[
B_t^{\mathrm{raw}}=U_t\Lambda_tU_t^\top,
\tag{31}
]
其中 (\Lambda_t=\mathrm{diag}(\lambda_1,\dots,\lambda_d)) 为非负特征值。

给定谱饱和函数 (f_L:\mathbb R_{\ge 0}\to\mathbb R_{\ge 0})（例如 (f_L(\lambda)=\min(\lambda,L))），定义
[
B_t := U_t f_L(\Lambda_t)U_t^\top,
\tag{32}
]
从而 (\lambda_{\max}(B_t)\le L)。

谱饱和的作用是：每个方向的“有效刚度”有上限，达到后不再继续变硬，从而避免数值病态与步长被极端压小。

### 5.2 自然梯度形式的稳定更新

使用增强几何（14），对增强能量（12）做预条件更新：
[
\eta_{t+1}=\eta_t-\alpha_t,(G_t^{\mathrm{aug}})^{-1},\nabla_\eta \mathcal F_t^{\mathrm{aug}}(\eta_t),
\quad \alpha_t>0.
\tag{33}
]
由于 (G_t^{\mathrm{aug}}\succ 0)，其逆会自动缩小“刚度更大”的方向步长，形成几何意义的自抑制（self-damping）。

### 5.3 实现友好的安全步长上界

若谱饱和保证 (0\le f_L(\lambda)\le L_B)，则 (\lambda_{\max}(B_t)\le L_B)。又由（10）有
[
J_{\mathrm{prior},t}=(\Sigma_t^{\mathrm{meet}}+\varepsilon I)^{-1}\preceq \varepsilon^{-1}I.
]
因此
[
\lambda_{\max}(G_t^{\mathrm{aug}})
\le \lambda_{\max}(G_0)+\lambda L_B + \tau/\varepsilon.
\tag{34}
]
在常见的光滑性假设下，可用（34）给出保守但可计算的步长选择：
[
\alpha_t \le \frac{c}{\lambda_{\max}(G_0)+\lambda L_B + \tau/\varepsilon},
\quad c\in(0,,\text{常数}).
\tag{35}
]
其中 (c) 由目标函数局部光滑常数决定；工程上可将 (c) 设为小于 1 的固定数并配合线搜索/退火。

---

## 6. 选题与更新的完整算法（可复现版本）

**输入**：先验 (b_0)，候选问题集合 (\mathcal Q)，通道 (Q_q(a\mid T))，初始参数 (\eta_0)，初始精度 (J_0\succ 0)，基准矩阵 (G_0\succ 0)，超参 (\lambda,\tau,\varepsilon)，谱饱和函数 (f_L)，以及目标构建器（Goal Constructor I 或 II）。

**循环 (t=0,1,2,\dots)**：

1. **当前信念与预测分布**：由 (\eta_t) 得到 (b_{\eta_t})，对任意 (q) 可计算 (p(a\mid q,\eta_t))。
2. **更新历史二阶累积并谱饱和**：用当前或近期梯度构造 (B_t^{\mathrm{raw}})（3），经（31）–（32）得到 (B_t)，构造 (G_t=G_0+\lambda B_t)。
3. **目标构建**：运行 Goal Constructor 得到 (\mathcal H_t)、(\eta_t^{\mathrm{meet}}(G))、(w_t(G))。由（9）计算 (\mu_t^{\mathrm{meet}},\Sigma_t^{\mathrm{meet}})，并由（10）得到 (J_{\mathrm{prior},t})。
4. **增强几何**：由（14）构造 (J_t^{\mathrm{aug}},G_t^{\mathrm{aug}})。
5. **评估候选问题**：对每个 (q\in\mathcal Q)，计算（或蒙特卡洛近似）选题分数
   [
   S_t(q)=\mathbb E_{a\sim p(\cdot\mid q,\eta_t)}
   \left[\left|(J_t^{\mathrm{aug}})^{-1}u_{q,a}(\eta_t)\right|_{G_t^{\mathrm{aug}}}^2\right]
   \quad\text{（等价于（15）的迹形式）}.
   ]
6. **选择并提问**：取
   [
   q_t\in\arg\max_{q\in\mathcal Q} S_t(q),
   ]
   并观察回答 (a_t)。
7. **更新统计精度**：更新 (J_{t+1}=J_t+I(q_t,\eta_t))。
8. **自然梯度更新参数**：用（33）更新 (\eta_{t+1})，步长 (\alpha_t) 可按（35）上界或线搜索设定。

---

## 7. 最低理论骨架（用于评审的可检验结论）

本节给出三块“最低但非平凡”的理论支撑：一步风险代理的形式、逆矩阵展开的余项控制、以及谱饱和下的下降性与步长可计算上界。

### 7.1 一步风险代理的迹形式（为何是白化 score）

（15）已经把 (S_t(q)) 写成明确的迹形式。其核心是：若一步更新可线性化为（5），则“更新增量在几何下的期望能量”由 Fisher 信息与白化矩阵共同决定，因此可以作为局部风险下降的可解释代理。

### 7.2 逆矩阵一阶展开与余项界（何时 myopic 代理可信）

令 (J\succ 0)，扰动为 (\Delta) 且 (|J^{-1}\Delta|_2<1)。则 Neumann 展开成立：
[
(J+\Delta)^{-1} = J^{-1} - J^{-1}\Delta J^{-1} + R,
\tag{36}
]
其中余项 (R) 满足界
[
|R|_2 \le \frac{|J^{-1}\Delta|_2^2}{1-|J^{-1}\Delta|_2},|J^{-1}|_2.
\tag{37}
]
该界可用于把“真实一步风险下降”与使用（15）的 myopic 代理之间的偏差控制在可检验的量级内（当每步信息增量相对当前精度足够小）。

### 7.3 谱饱和 SPD 预条件器下的下降性与安全步长

若 (\mathcal F_t^{\mathrm{aug}}) 在局部满足 (L)-光滑（梯度 Lipschitz），且 (G_t^{\mathrm{aug}}\succ 0) 谱有界，则（33）是标准的预条件梯度下降形式。配合（34）–（35）即可得到实现友好的保守步长上界，从而保证 (\mathcal F_t^{\mathrm{aug}}) 单调下降（或在噪声梯度下的期望下降）。

---

## 8. 为什么同时维护 (J_t) 与 (B_t)

尽管在“未饱和且权重一致”的理想化情形下，累计精度 (J_t) 与经验外积累积 (B_t^{\mathrm{raw}}) 可能同源同尺度，我们仍**有意区分并分别维护**它们：

* (B_t) 进入预条件器 (G_t=G_0+\lambda B_t)，并施加谱饱和以保证数值稳定与良条件性（面向“几何/稳定性”）。
* (J_t) 进入选题评估的白化精度 ((J_t^{\mathrm{aug}})^{-1})，应尽量保留原始信息累积，避免系统性低估精度增长（面向“统计/评估”）。

若对 (J_t) 也施加谱饱和，会人为压低精度增长，使选题准则过度保守，从而降低探索效率。

---

## Related Work and Explicit Comparisons

本节将我们的方法与四类强相关方向进行结构化对比：基于互信息的主动学习、贝叶斯实验设计、信息比率类策略、以及协方差/度规自适应类方法。我们强调三点：
(i) 我们的准则在若干退化条件下会化简为已知目标（sanity check）；
(ii) 在一般情形下，我们引入了“历史诱导的代价几何”与“目标曲率注入”，从而与现有目标函数产生本质差异；
(iii) 这些差异可用可检验的命题形式陈述，而非仅停留在叙事层面。

### Notation recap (for comparison)

* 潜在状态：(T\in\mathcal T)；指数族信念参数：(\eta\in\mathbb R^d)；信念分布：(b_\eta(T))。
* 候选问题：(q\in\mathcal Q)，回答：(a\in\mathcal A)，预测分布：
  [
  p(a\mid q,\eta)=\sum_{T\in\mathcal T} b_\eta(T),Q_q(a\mid T).
  ]
* score：
  [
  u_{q,a}(\eta)=\nabla_\eta\log p(a\mid q,\eta),
  ]
  Fisher 信息：
  [
  I(q,\eta)=\mathbb E_{a\sim p(\cdot\mid q,\eta)}[u_{q,a}(\eta)u_{q,a}(\eta)^\top].
  ]
* 精度矩阵 (J_t\succ 0) 表示累计统计信息；目标构建器给出
  [
  J_{\mathrm{prior},t}=(\Sigma_t^{\mathrm{meet}}+\varepsilon I)^{-1}\succ 0.
  ]
* 历史预条件器（含谱饱和与曲率注入）：
  [
  G_t^{\mathrm{aug}}=G_0+\lambda B_t+\tau J_{\mathrm{prior},t}\succ 0.
  ]
* 我们的选题准则为
  [
  S_t(q):=\mathrm{tr}!\Big(G_t^{\mathrm{aug}},(J_t+\tau J_{\mathrm{prior},t})^{-1},I(q,\eta_t),(J_t+\tau J_{\mathrm{prior},t})^{-1}\Big),
  ]
  其等价于 (\mathbb E_a[|(J_t+\tau J_{\mathrm{prior},t})^{-1}u_{q,a}|^2_{G_t^{\mathrm{aug}}}])，但 trace 形式更便于对比与实现。

---

## 1. Mutual-information–based active learning (BALD family)

互信息类方法直接最大化潜变量与回答之间的互信息：
[
q^{\mathrm{MI}}\in\arg\max_{q\in\mathcal Q} I(T; a \mid q,\mathcal D_t),
]
其中 (\mathcal D_t) 为历史数据。互信息可写为“预测熵减条件熵”的差：
[
I(T; a\mid q,\mathcal D_t)=H(a\mid q,\mathcal D_t)-\mathbb E_{T\sim b_{\eta_t}}[H(a\mid q,T)].
]

### Proposition 1 (local quadratic connection: MI reduces to a Fisher-type criterion)

**Proposition 1 (local MI–Fisher connection).**
设在 (\eta_t) 附近，(\eta\mapsto p(a\mid q,\eta)) 可二阶展开，且 (\eta) 的不确定性可由局部协方差 (\Sigma_t) 近似（例如拉普拉斯近似）。则当 (|\Sigma_t|) 足够小时，有
[
I(T; a\mid q,\mathcal D_t)=\frac12,\mathrm{tr}!\big(I(q,\eta_t),\Sigma_t\big)+O(|\Sigma_t|^2),
]
其中 (I(q,\eta_t)) 为 Fisher 信息矩阵。

*Interpretation.* 在后验尖锐阶段，最大化互信息近似等价于最大化 (\mathrm{tr}(I\Sigma_t))，即“沿后验不确定方向的信息增益”。这解释了互信息类方法与 Fisher/实验设计类方法在渐近阶段的趋同。

### Proposition 2 (non-equivalence in general: cost-weighted and goal-curvature–aware)

互信息类准则本质上是“熵/不确定性”的标量度量；而我们的准则引入两类额外结构：
(i) 代价几何 (G_t^{\mathrm{aug}}) 对不同参数方向赋予不同“误差严重度”；
(ii) 目标曲率 (\tau J_{\mathrm{prior},t}) 改变白化精度，从而改变信息增益的方向性。

**Proposition 2 (strict separation from MI objectives).**
除非同时满足以下退化条件：

* (G_t^{\mathrm{aug}}=\gamma I)（各向同性代价几何），
* (J_{\mathrm{prior},t}=0)（无目标曲率注入），
* (\Sigma_t\propto J_t^{-1}) 且互信息由二次近似主导（忽略 (O(|\Sigma_t|^2)) 余项），

否则最大化 (S_t(q)) 与最大化互信息目标一般不等价，并可能给出不同的候选问题排序。

*Interpretation.* 当存在结构化代价或显式目标盆地时，互信息把“减少不确定性”当作唯一目标，而 (S_t(q)) 会优先压缩在 (G_t^{\mathrm{aug}}) 下更昂贵、且在 (J_{\mathrm{prior},t}) 注入后更具方向性的误差分量，因此原则上不同。

---

## 2. Bayesian experimental design (A-/D-optimality and variants)

实验设计类方法通常在参数层面最小化后验协方差 (\Sigma) 的某种标量化（如迹或行列式）。用 Fisher 信息或观测信息近似后验精度 (J) 时，常见目标包括：

* **A-optimality**：最小化 (\mathrm{tr}(\Sigma))；
* **D-optimality**：最小化 (\log\det(\Sigma))（等价最大化 (\log\det(J))）。

我们的准则在存在代价几何与目标曲率注入时，可被视为一种**加权的 A-optimal 增益最大化**，其权重来自 (G_t^{\mathrm{aug}})。

### Proposition 3 (degeneracy to standard A-optimal gain)

**Proposition 3 (reduction to A-optimal design).**
若 (G_t^{\mathrm{aug}}=I)，且 (J_{\mathrm{prior},t}=0)（即 (J_t^{\mathrm{aug}}=J_t)），并在“单步信息增量小”的 regime 下使用一阶逆矩阵展开
[
(J_t+\Delta)^{-1}\approx J_t^{-1}-J_t^{-1}\Delta J_t^{-1},
]
则最大化 (S_t(q)) 等价于最大化 A-optimality 的单步下降量：
[
S_t(q)=\mathrm{tr}!\big(J_t^{-1} I(q,\eta_t) J_t^{-1}\big),
]
对应于使 (\mathrm{tr}(J_{t+1}^{-1})) 最大幅度下降的贪心准则（在 (\Delta) 相对 (J_t) 足够小的前提下成立）。

### Proposition 4 (degeneracy to D-optimal gain under precision-as-metric)

为避免“你只覆盖 A-opt，没说 D-opt”的质疑，我们给出一个可检验的 D-opt 退化关系：当代价几何选择为精度本身时，你的迹准则会退化为 D-opt 的经典一阶增益形式。

**Proposition 4 (reduction to D-optimal gain when (G_t^{\mathrm{aug}}=J_t^{\mathrm{aug}})).**
若取 (G_t^{\mathrm{aug}}=J_t^{\mathrm{aug}})（即用精度诱导代价几何），则
[
S_t(q)=\mathrm{tr}!\big(I(q,\eta_t),J_t^{\mathrm{aug},-1}\big).
]
并且当 (J_t^{\mathrm{aug}}) 足够大、单步增量满足 (|J_t^{\mathrm{aug},-1}I(q,\eta_t)|_2\ll 1) 时，有
[
\log\det(J_t^{\mathrm{aug}}+I(q,\eta_t))-\log\det(J_t^{\mathrm{aug}})
=====================================================================

\mathrm{tr}!\big(I(q,\eta_t),J_t^{\mathrm{aug},-1}\big)+O(|J_t^{\mathrm{aug},-1}I|_2^2),
]
因此最大化 (S_t(q)) 等价于最大化 D-optimal 的单步 (\log\det) 增益（在该近似 regime 下成立）。

*Interpretation.* 这说明你的 trace 结构不是“只能得到 A-opt”，而是通过不同的几何选择，可以覆盖 D-opt 的经典贪心增益；一般情形下你选择 (G_t^{\mathrm{aug}}\neq J_t^{\mathrm{aug}}) 是为了表达“代价几何”与“统计精度”刻意分离的设计取向。

### Proposition 5 (general case: cost-sensitive experimental design)

**Proposition 5 (cost-weighted A-optimal gain).**
在一般情形下，我们的准则可解释为“以代价几何 (G_t^{\mathrm{aug}}) 加权的 A-optimal 增益”：
[
S_t(q)=\mathrm{tr}!\big(G_t^{\mathrm{aug}},J_t^{\mathrm{aug},-1},I(q,\eta_t),J_t^{\mathrm{aug},-1}\big),
\quad
J_t^{\mathrm{aug}}:=J_t+\tau J_{\mathrm{prior},t}.
]
当 (G_t^{\mathrm{aug}}) 不是标量倍单位阵时，该目标不再等价于任何各向同性的 A-/D-opt 标量化，而更接近“方向敏感的后验风险下降”。

---

## 3. Information-ratio strategies (information-directed sampling family)

信息比率类策略的共同主题是：不是单纯最大化信息增益，而是平衡“行动代价/后悔”与“信息增益”。抽象形式是最小化某种比率：
[
\text{ratio}(q)=\frac{\text{(expected loss proxy)}^2}{\text{(information gain proxy)}}.
]

我们的框架并不显式使用“比率”，但可以给出严格对应：我们的 (S_t(q)) 是一个“几何化的信息增益”项；而目标构建器与曲率注入提供了一种可计算的“目标一致性代理”，并且我们选择把它注入二阶而不是以一阶漂移显式出现（对应你文中“方差主导漂移”的论证）。

### Proposition 6 (geometric information gain as a canonical denominator)

**Proposition 6 (a canonical geometric information gain proxy).**
定义几何风险（参数误差在代价几何下的二次型期望）为
[
\mathcal R_t:=\mathbb E\big[,|\eta-\eta^\star|^2_{G_t^{\mathrm{aug}}}\big].
]
在局部线性化与一阶逆矩阵展开可控的条件下，单步风险下降可由
[
\Delta \mathcal R_t(q)\ \approx\ \mathrm{tr}!\big(G_t^{\mathrm{aug}},J_t^{\mathrm{aug},-1},I(q,\eta_t),J_t^{\mathrm{aug},-1}\big)=S_t(q)
]
近似刻画，因此 (S_t(q)) 可作为信息比率框架中“信息增益代理”的一个规范选择，并且内含代价几何与目标曲率结构。

### Proposition 7 (why one-step proxy is defensible: remainder control)

**Proposition 7 (one-step proxy is consistent under small incremental information).**
若对所有候选问题 (q) 有
[
\big|J_t^{\mathrm{aug},-1}I(q,\eta_t)\big|_2\le \delta,\quad \delta<1,
]
则逆矩阵展开的余项可界，从而单步 proxy (S_t(q)) 与真实后验风险下降之间的相对偏差为 (O(\delta^2))。因此在“已累积足够信息”的阶段，使用 myopic proxy 不会系统性偏离多步目标。

*Interpretation.* 这把“为何不做 MPC 式远期优化”落实为可检验条件：当单步增量相对当前精度小，贪心 proxy 的余项可控，适合用作每步决策。

---

## 4. Covariance / metric adaptation (CMA-style adaptation and natural-gradient families)

该类方法维护一个矩阵（协方差或度规）以适应搜索空间的各向异性，并解决矩阵退化/爆炸的稳定性问题。我们的方法同样维护矩阵，但其语义与使用方式不同：

* 我们的 (B_t^{\mathrm{raw}}=\sum_{i\le t}s_i s_i^\top) 是沿实际交互轨迹累积的经验二阶矩（empirical Fisher 型）；
* 我们对其做谱饱和得到 (B_t)，并将其用于预条件器 (G_t=G_0+\lambda B_t) 以控制几何刚度与数值条件数；
* 同时保持 (J_t) 作为统计精度累积用于评估，不对其做同样的饱和（“几何稳定性”与“统计精度评估”刻意分离）。

### Proposition 8 (when metric adaptation coincides with Fisher/natural-gradient geometry)

**Proposition 8 (coincidence under no saturation and matched weighting).**
若不施加谱饱和（即 (B_t=B_t^{\mathrm{raw}})），且 (s_i) 由同一数据项损失 (\ell_i(\eta)) 的梯度给出，并与 (J_t) 的累计权重一致，则存在标量 (c_t>0) 使得
[
B_t^{\mathrm{raw}}\approx c_t,J_t
]
在局部近似意义下成立（例如二者都近似同一 Fisher 信息的时间累积）。此时 (G_t) 与统计 Fisher 几何在尺度上对齐，更新等价于一种自然梯度/预条件梯度形式。

*Interpretation.* 该命题给出“同源同尺度”关系成立的精确条件：不饱和且同权重；也解释了引入谱饱和后为何需要区分 (B_t) 与 (J_t)。

### Proposition 9 (spectral saturation: stability–geometry trade-off)

**Proposition 9 (stability–geometry trade-off).**
设谱饱和函数满足 (0\le f_L(\lambda)\le L_B)。则对任意 (t)，(B_t\succeq 0) 且 (\lambda_{\max}(B_t)\le L_B)，因此
[
\lambda_{\max}(G_t^{\mathrm{aug}})\le \lambda_{\max}(G_0)+\lambda L_B+\tau/\varepsilon,
]
从而预条件器谱有界并可导出安全步长。另一方面，若饱和不对应任何势函数的 Hessian，则 (G_t) 一般不再满足 Hessian 的可积性条件；然而只要 (G_t^{\mathrm{aug}}\succ 0)，预条件下降性仍成立（对应你方法中的“饱和后下降性”结论）。

*Interpretation.* 这把“谱饱和破坏几何自然性”的质疑转化为明确 trade-off：牺牲严格 Hessian 几何的可积性，换取全程可控的条件数与下降保证。

---

## Summary: degeneracies, separations, and what our additions change

* **互信息类（BALD family）**：在后验尖锐、局部二次近似成立时，互信息 (\approx \tfrac12 \mathrm{tr}(I\Sigma)) 与 Fisher 增益相关（Proposition 1）；但缺乏代价几何与目标曲率结构，故一般不等价（Proposition 2）。
* **实验设计类（A-/D-optimality）**：当 (G_t^{\mathrm{aug}}=I,\tau=0) 时退化为 A-opt 贪心形式（Proposition 3）；当 (G_t^{\mathrm{aug}}=J_t^{\mathrm{aug}}) 时退化为 D-opt 的单步 (\log\det) 增益（Proposition 4）；一般情形为代价加权的方向敏感风险下降（Proposition 5）。
* **信息比率类（IDS-style）**：(S_t(q)) 可解释为几何化信息增益代理（Proposition 6），并在“单步增量小”时余项可控，从而为 myopic 选择提供可辩护条件（Proposition 7）。
* **协方差/度规自适应类（CMA-style / natural-gradient families）**：不饱和且权重一致时 (B_t) 与 (J_t) 局部同源同尺度（Proposition 8）；引入饱和后得到稳定性上界与下降保证，但放弃 Hessian 可积性（Proposition 9）。

---

## Positioning statement (one paragraph)

综合上述对比，我们的方法不是对既有贝叶斯设计或互信息主动学习的符号改写。其关键差异在于：
(1) 采用随历史累积的方向性代价几何 (G_t^{\mathrm{aug}})，把“误差严重程度”从标量提升为可学习的各向异性结构；
(2) 通过目标构建器得到 meeting family 的二阶统计量，并将其以精度矩阵 (J_{\mathrm{prior},t}) 的形式注入白化精度与预条件器，从而在局部 regime 下绕开一阶漂移退化并直接改变方差收缩方向；
(3) 使用谱饱和把长期累积的经验二阶矩控制在有界谱内，以保证数值稳定与下降性，从而使该几何框架在长时程交互中可实现且可分析。 


