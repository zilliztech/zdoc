---
title: "IndexParam | Java"
slug: /java/java/Management-IndexParam
sidebar_label: "IndexParam"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "IndexParam 实例包含用于配置 Collection 字段索引的参数。 | Java"
type: docx
token: PpTcd5ptzoYJjZxRPdMcQvSjnDc
sidebar_position: 10
keywords: 
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz Cloud
  - 什么是 Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - IndexParam
  - javaV230
displayed_sidebar: javaSidebar

---

# IndexParam

IndexParam 定义用于配置 Collection 字段索引的参数。

```java
IndexParam.builder()
    .fieldName(String fieldName)
    .indexType(IndexType indexType)
    .metricType(MetricType metricType)
    .extraParams(Map<String, Object> extraParams)
    .build()
```

**构建器方法：**

- `fieldName(String fieldName)`

    要建立索引的字段名称。

- `indexType(IndexType indexType)`

    要在该字段上构建的索引类型。可用索引类型请参见 IndexType。请参见 [IndexType](./Management-IndexType)。

- `metricType(MetricType metricType)`

    向量相似度的度量类型。可用度量类型请参见 MetricType。请参见 [MetricType](./Management-MetricType)。

- `extraParams(Map<String, Object> extraParams)`

    以键值对形式表示的额外索引专用参数。例如，对于 HNSW 索引，可使用 `{"M": 16, "efConstruction": 256}`。

**返回：**

*IndexParam*

**异常：**

**[MilvusClientException](./Client-MilvusClientException)**

当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.common.IndexParam;
import java.util.Collections;

IndexParam indexParam = IndexParam.builder()
    .fieldName("vector")
    .indexType(IndexParam.IndexType.HNSW)
    .metricType(IndexParam.MetricType.COSINE)
    .extraParams(Collections.singletonMap("M", "16"))
    .build();
```
