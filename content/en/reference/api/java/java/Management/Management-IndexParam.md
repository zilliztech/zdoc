---
title: "IndexParam | Java"
slug: /java/java/Management-IndexParam
sidebar_label: "IndexParam"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "A IndexParam instance holds the parameters for configuring an index on a collection field. | Java"
type: docx
token: PpTcd5ptzoYJjZxRPdMcQvSjnDc
sidebar_position: 10
keywords: 
  - milvus db
  - milvus vector db
  - Zilliz Cloud
  - what is milvus
  - zilliz
  - zilliz cloud
  - cloud
  - IndexParam
  - javaV230
displayed_sidebar: javaSidebar

---

# IndexParam

IndexParam defines the parameters for configuring an index on a collection field.

```java
IndexParam.builder()
    .fieldName(String fieldName)
    .indexType(IndexType indexType)
    .metricType(MetricType metricType)
    .extraParams(Map<String, Object> extraParams)
    .build()
```

**BUILDER METHODS:**

- `fieldName(String fieldName)`

    The name of the field to index.

- `indexType(IndexType indexType)`

    The type of index to build on the field. For available index types, refer to IndexType. See [IndexType](./Management-IndexType).

- `metricType(MetricType metricType)`

    The metric type for vector similarity measurement. For available metric types, refer to MetricType. See [MetricType](./Management-MetricType).

- `extraParams(Map<String, Object> extraParams)`

    Additional index-specific parameters as key-value pairs. For example, `{"M": 16, "efConstruction": 256}` for HNSW indexes.

**RETURNS:**

*IndexParam*

**EXCEPTIONS:**

**[MilvusClientException](./Client-MilvusClientException)**

This exception will be raised when any error occurs during this operation.

## Example\{#example}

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
