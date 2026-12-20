---
title: "FunctionChainStage | Python"
slug: /python/python/Vector-FunctionChainStage
sidebar_label: "FunctionChainStage"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "FunctionChainStage 实例是函数链可以运行的一个执行阶段。 | Python"
type: docx
token: IUVldU03IosKJqxo8W9cU0g5nWh
sidebar_position: 2
keywords: 
  - LLM 评估
  - 稀疏与稠密
  - 稠密向量
  - 分层可导航小世界
  - zilliz
  - zilliz cloud
  - 云
  - FunctionChainStage
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FunctionChainStage

此枚举提供以下常量。

```python
class FunctionChainStage(IntEnum):
    UNSPECIFIED = 0
    INGESTION = 1
    PRE_PROCESS = 2
    L0_RERANK = 3
    L1_RERANK = 4
    L2_RERANK = 5
    POST_PROCESS = 6
```

**常量：**

- **UNSPECIFIED** (0)

    未指定的阶段。

- **INGESTION** (1)

    在数据摄取期间运行。

- **PRE_PROCESS** (2)

    在主查询 /search 过程之前运行。

- **L0_RERANK** (3)

    在第一个重排序阶段运行。

- **L1_RERANK** (4)

    在第二个重排序阶段运行。

- **L2_RERANK** (5)

    在第三个重排序阶段运行。

- **POST_PROCESS** (6)

    在主查询 /search 过程之后运行。

## 示例\{#example}

为 L2 重排序阶段创建函数链。

```python
from pymilvus import FunctionChain, FunctionChainStage

chain = FunctionChain(FunctionChainStage.L2_RERANK)
```
