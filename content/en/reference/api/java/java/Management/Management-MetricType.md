---
title: "MetricType | Java"
slug: /java/java/Management-MetricType
sidebar_label: "MetricType"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "A MetricType instance is an enumeration constant. The enumeration provides the following constants. | Java"
type: docx
token: GEcrdVWnboOetOx08RrcRHVhn3g
sidebar_position: 14
keywords: 
  - Multimodal search
  - vector search algorithms
  - Question answering system
  - llm-as-a-judge
  - zilliz
  - zilliz cloud
  - cloud
  - MetricType
  - javaV230
displayed_sidebar: javaSidebar

---

# MetricType

This enumeration provides metric types for vector similarity measurement.

```java
public enum MetricType
```

**Constants:**

- **INVALID**

    An invalid metric type.

- **L2**

    Euclidean distance. This applies to float vectors only.

- **IP**

    Inner product. This applies to float vectors only.

- **COSINE**

    Cosine similarity. This applies to float vectors only.

- **HAMMING**

    Hamming distance. This applies to binary vectors only.

- **JACCARD**

    Jaccard distance. This applies to binary vectors only.

- **MHJACCARD**

    Modified Hamming-Jaccard distance. This applies to binary vectors only.

- **BM25**

    BM25 score for sparse vectors. This applies to sparse vector fields derived from BM25 functions.

- **MAX_SIM**

    Maximum similarity, equal to `MAX_SIM_COSINE`. This applies only to vectors in Struct elements.

- **MAX_SIM_COSINE**

    Maximum cosine similarity for vectors inside a Struct field.

- **MAX_SIM_IP**

    Maximum inner-product similarity for vectors inside a Struct field.

- **MAX_SIM_L2**

    Maximum Euclidean-distance similarity for vectors inside a Struct field.

- **MAX_SIM_JACCARD**

    Maximum Jaccard similarity for binary vectors inside a Struct field.

- **MAX_SIM_HAMMING**

    Maximum Hamming similarity for binary vectors inside a Struct field.

## Example\{#example}

```java
import io.milvus.v2.common.IndexParam;

IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
```
