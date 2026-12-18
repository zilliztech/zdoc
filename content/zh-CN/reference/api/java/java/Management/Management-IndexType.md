---
title: "IndexType | Java"
slug: /java/java/Management-IndexType
sidebar_label: "IndexType"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "IndexType 实例是一个枚举常量。该枚举提供以下常量。 | Java"
type: docx
token: Zh6adGbCBoqXsPxnvGXcfrMwnhc
sidebar_position: 11
keywords: 
  - 异常检测
  - 句子转换器
  - 推荐系统
  - 信息检索
  - Zilliz
  - Zilliz Cloud
  - 云
  - IndexType
  - javaV230
displayed_sidebar: javaSidebar

---

# IndexType

此枚举提供 Collection 字段的索引类型。

```java
public enum IndexType
```

**常量：**

- **None**

    未设置索引类型。

- **FLAT**

    一种暴力索引，可计算精确距离。仅适用于浮点向量。

- **IVF_FLAT**

    一种倒排文件索引，将向量划分到多个簇中。仅适用于浮点向量。

- **IVF_SQ8**

    一种用于存储标量量化向量的 IVF 索引。仅适用于浮点向量。

- **IVF_PQ**

    一种用于存储乘积量化向量的 IVF 索引。仅适用于浮点向量。

- **HNSW**

    一种基于图的索引，使用分层可导航小世界（Hierarchical Navigable Small World）算法。仅适用于浮点向量。

- **HNSW_SQ**

    一种用于存储标量量化向量的 HNSW 索引。仅适用于浮点向量。

- **HNSW_PQ**

    一种用于存储乘积量化向量的 HNSW 索引。仅适用于浮点向量。

- **HNSW_PRQ**

    一种采用乘积量化路由和原始数据精化的 HNSW 索引。仅适用于浮点向量。

- **DISKANN**

    一种基于磁盘的索引，专为大规模数据设计。仅适用于浮点向量。

- **AUTOINDEX**

    一种由 Milvus 自动选择的索引类型。

- **SCANN**

    一种基于聚类的索引，可实现高效的近似搜索。仅适用于浮点向量。

- **IVF_RABITQ**

    一种采用残差自适应位量化的 IVF 索引。仅适用于稠密浮点向量。

- **AISAQ**

    一种采用加性量化的近似倒排索引。仅适用于稠密浮点向量。

- **GPU_IVF_FLAT**

    一种 GPU 加速的 IVF-FLAT 索引。仅适用于 GPU 索引上的浮点向量。

- **GPU_IVF_PQ**

    一种 GPU 加速的 IVF-PQ 索引。仅适用于 GPU 索引上的浮点向量。

- **GPU_BRUTE_FORCE**

    一种 GPU 加速的暴力索引。仅适用于 GPU 索引上的浮点向量。

- **GPU_CAGRA**

    一种基于 CAGRA 的 GPU 加速图索引。仅适用于 GPU 索引上的浮点向量。

- **BIN_FLAT**

    一种用于二进制向量的暴力索引。仅适用于二进制向量。

- **BIN_IVF_FLAT**

    一种用于二进制向量的倒排文件索引。仅适用于二进制向量。

- **MINHASH_LSH**

    一种用于二进制向量的基于 MinHash 的 LSH 索引。仅适用于二进制向量。

- **TRIE ("Trie")**

    一种用于 VarChar 字段的 Trie 索引。仅适用于 VarChar 字段。

- **NGRAM**

    一种用于 VarChar 字段和 JSON 字段 `json_path` 的 n-gram 索引。

- **RTREE**

    一种用于几何字段的 R-tree 索引。仅适用于几何字段。

- **STL_SORT**

    一种用于数值字段的基于排序的索引。仅适用于数值标量字段。

- **INVERTED**

    一种用于标量字段和 JSON 字段 `json_path` 的倒排索引。

- **BITMAP**

    一种用于标量字段的位图索引，但不包括 `JSON`、`FLOAT` 和 `DOUBLE` 字段。

- **SPARSE_INVERTED_INDEX**

    一种用于稀疏向量的倒排索引。仅适用于稀疏向量。

- **SPARSE_WAND**

    一种使用 WAND 算法的稀疏向量索引。自 Milvus 2.5.4 起，建议在倒排索引中优先使用 `INVERTED_INDEX_ALGO="DAAT_WAND"`；此值仍保留以保持兼容性。

- **FMINDEX**

    一种用于 VarChar 字段的精确字节级子串索引。它可响应锚定的 `LIKE` 查询，支持前缀、中缀或后缀匹配，且无需重新检查候选结果。仅适用于 VarChar 字段。

## 示例\{#example}

```java
import io.milvus.v2.common.IndexParam;

IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .metricType(IndexParam.MetricType.COSINE)
        .build();
```
