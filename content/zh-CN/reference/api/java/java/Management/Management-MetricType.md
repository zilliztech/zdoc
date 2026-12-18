---
title: "MetricType | Java"
slug: /java/java/Management-MetricType
sidebar_label: "MetricType"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "MetricType 实例是一个枚举常量。该枚举提供以下常量。 | Java"
type: docx
token: GEcrdVWnboOetOx08RrcRHVhn3g
sidebar_position: 14
keywords: 
  - 多模态搜索
  - 向量搜索算法
  - 问答系统
  - LLM 作为评判者
  - Zilliz
  - Zilliz Cloud
  - 云
  - MetricType
  - javaV230
displayed_sidebar: javaSidebar

---

# MetricType

此枚举提供用于向量相似度衡量的度量类型。

```java
public enum MetricType
```

**常量：**

- **INVALID**

    无效的度量类型。

- **L2**

    欧几里得距离。仅适用于浮点向量。

- **IP**

    内积。仅适用于浮点向量。

- **COSINE**

    余弦相似度。仅适用于浮点向量。

- **HAMMING**

    汉明距离。仅适用于二进制向量。

- **JACCARD**

    Jaccard 距离。仅适用于二进制向量。

- **MHJACCARD**

    修改后的汉明-Jaccard 距离。仅适用于二进制向量。

- **BM25**

    稀疏向量的 BM25 分数。仅适用于由 BM25 函数派生的稀疏向量字段。

- **MAX_SIM**

    最大相似度，等于 `MAX_SIM_COSINE`。仅适用于 Struct 元素中的向量。

- **MAX_SIM_COSINE**

    Struct 字段内向量的最大余弦相似度。

- **MAX_SIM_IP**

    Struct 字段内向量的最大内积相似度。

- **MAX_SIM_L2**

    Struct 字段内向量的最大欧几里得距离相似度。

- **MAX_SIM_JACCARD**

    Struct 字段内二进制向量的最大 Jaccard 相似度。

- **MAX_SIM_HAMMING**

    Struct 字段内二进制向量的最大汉明相似度。

## 示例\{#example}

```java
import io.milvus.v2.common.IndexParam;

IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
```
