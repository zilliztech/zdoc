---
title: "FunctionChain | Node.js"
slug: /node/node/Vector-FunctionChain
sidebar_label: "FunctionChain"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "为 Milvus 执行阶段构建有序的操作链，通过 function_chains 传递给 search、query 和 hybridSearch。 | Node.js"
type: origin
token: shared-Vector-FunctionChain
sidebar_position: 1
keywords: 
  - FunctionChain
  - 函数链
  - FunctionChainStage
  - 重排序
  - 混合搜索
  - col
  - fn
  - zilliz
  - Zilliz Cloud
  - 云
  - nodejs30
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: nodeSidebar

---

# FunctionChain

为 Milvus 执行阶段构建有序的操作链。通过 `function_chains` 参数将函数链传递给 `search()`、`query()` 和 `hybridSearch()`，以便在服务端处理候选结果（例如排序、合并，或使用重排序模型评分）。

```typescript
export class FunctionChain {
  constructor(
    stage: FunctionChainStage,
    options?: { name?: string; outputColumns?: readonly string[] }
  )
}
```

**参数：**

- **stage**（*[FunctionChainStage](#functionchainstage)*）-

    **[必需]**

    Milvus 执行该链的阶段。

- **options**（*\{ name?: string, outputColumns?: readonly string[] }*）-

    可选的链名称；对于已命名的 **QUERY_SCAN** 链，还表示要返回的输出列。

**方法：**

- `map(output: string, expr: FunctionChainExpr): this` -

    将表达式的结果写入临时列或系统列。

- `sort(by: string | ColumnRef, options?: { desc?: boolean, tieBreakCol?: string | ColumnRef }): this` -

    按列排序，可选择使用第二列来打破平局。默认按降序排列。

- `limit(limit: number, offset?: number): this` -

    保留一页结果。`limit` 必须为正的安全整数，`offset` 必须为非负的安全整数。

- `merge(strategy: 'rrf' | 'weighted' | 'max' | 'sum' | 'avg', options?: { weights?: number[], normScore?: boolean, k?: number }): this` -

    使用指定的融合策略合并混合搜索中的候选列表。

- `toProto(): FunctionChainSpec` -

    返回函数链的 protobuf 形状对象。

## col()\{#col}

引用 Collection 字段、临时列或系统列，以便在函数链表达式中使用。

```typescript
col(name: string): ColumnRef
```

## fn\{#fn}

用于 `FunctionChain.map()` 的表达式辅助函数。

- `numCombine(columns, options?): FunctionChainExpr` -

    合并两个或多个数值列。选项接受 `mode`（`multiply`、`sum`、`max`、`min`、`avg` 或 `weighted`）和 `weights`。

- `decay(column, options): FunctionChainExpr` -

    使用 `gauss`、`exp` 或 `linear` 衰减函数，根据距原点的距离计算分数。

- `roundDecimal(column, { decimal }): FunctionChainExpr` -

    将数值列舍入到固定精度。`decimal` 必须是 `[0, 6]` 中的整数。

- `rerankModel(column, options): FunctionChainExpr` -

    使用已配置的重排序提供方为文本列评分。

- `xgboost(features, { modelResource, output? }): FunctionChainExpr` -

    使用已注册的 UBJ XGBoost 模型为数值特征评分。`output` 为 `default` 或 `raw`。

## FunctionChainStage\{#functionchainstage}

定义函数链的执行阶段。

```typescript
export enum FunctionChainStage {
  UNSPECIFIED = 0,
  INGESTION = 1,
  PRE_PROCESS = 2,
  L0_RERANK = 3,
  L1_RERANK = 4,
  L2_RERANK = 5,
  POST_PROCESS = 6,
  QUERY_SCAN = 7,
}
```

**常量：**

- **UNSPECIFIED**（0）-

    未指定的阶段。

- **INGESTION**（1）-

    数据摄取阶段。

- **PRE_PROCESS**（2）-

    预处理阶段。

- **L0_RERANK**（3）-

    L0 重排序阶段。

- **L1_RERANK**（4）-

    L1 重排序阶段。

- **L2_RERANK**（5）-

    L2 重排序阶段。

- **POST_PROCESS**（6）-

    后处理阶段。

- **QUERY_SCAN**（7）-

    `query()` 使用的查询扫描阶段。

## FunctionChains\{#functionchains}

单个函数链构建器或规范，或由其中任一类型组成的有序数组。

```typescript
export type FunctionChains =
  | FunctionChain
  | FunctionChainSpec
  | readonly (FunctionChain | FunctionChainSpec)[];
```

## 示例\{#example}

```javascript
import {
    MilvusClient,
    FunctionChain,
    FunctionChainStage,
    col,
    fn,
} from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const chain = new FunctionChain(FunctionChainStage.QUERY_SCAN, {
    name: 'sort_by_price',
})
    .map('price_rounded', fn.roundDecimal(col('price'), { decimal: 2 }))
    .sort('price_rounded', { desc: false });

const res = await client.search({
    collection_name: 'my_collection',
    vector: [1, 2, 3, 4],
    limit: 5,
    function_chains: chain,
});
```
