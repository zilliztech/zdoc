---
title: "FunctionChainStage | Java"
slug: /java/java/FunctionChain-FunctionChainStage
sidebar_label: "FunctionChainStage"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "FunctionChainStage 实例指定函数链运行所在的执行阶段。数值与 gRPC `FunctionChainStage` 消息一致。 | Java"
type: docx
token: E1GAdX9woo39BTxEwfocb6fVnCb
sidebar_position: 5
keywords: 
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - zilliz
  - zilliz cloud
  - 云
  - FunctionChainStage
  - javaV230
displayed_sidebar: javaSidebar

---

# FunctionChainStage

此枚举指定函数链运行所在的执行阶段。数值与 gRPC `FunctionChainStage` 消息一致。

```java
io.milvus.v2.service.vector.request.FunctionChainStage
```

**常量：**

- **UNSPECIFIED**

    未设置的阶段。

- **INGESTION**

    在数据摄取期间运行。

- **PRE_PROCESS**

    在搜索之前运行。

- **L0_RERANK**

    应用于搜索结果的第一个重排阶段。

- **L1_RERANK**

    应用于搜索结果的第二个重排阶段。

- **L2_RERANK**

    应用于搜索结果的第三个重排阶段。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.FunctionChain;
import io.milvus.v2.service.vector.request.FunctionChainStage;

// Build a FunctionChain with a rerank stage
FunctionChain chain = FunctionChain.builder()
        .stage(FunctionChainStage.L2_RERANK)
        .name("fresh_popular_rerank")
        .build();
```

{/* category: Vector; action: CREATE; addedSince: v3.0.x */}
