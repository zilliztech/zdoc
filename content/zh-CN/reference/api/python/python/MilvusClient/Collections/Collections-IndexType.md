---
title: "IndexType | Python"
slug: /python/python/Collections-IndexType
sidebar_label: "IndexType"
beta: false
added_since: Inherit
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "这是一个提供以下常量的枚举。 | Python"
type: docx
token: SlrCd1GEbooMh2xLylZc6Oirnrc
sidebar_position: 15
keywords: 
  - NLP
  - 神经网络
  - 深度学习
  - 知识库
  - Zilliz
  - Zilliz Cloud
  - 云
  - IndexType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# IndexType

这是一个提供以下常量的枚举。

```python
class IndexType(str, Enum):
    GPU_BRUTE_FORCE = "GPU_BRUTE_FORCE"
    GPU_IVF_FLAT = "GPU_IVF_FLAT"
    GPU_IVF_PQ = "GPU_IVF_PQ"
    GPU_CAGRA = "GPU_CAGRA"
    FLAT = "FLAT"
    IVF_FLAT = "IVF_FLAT"
    IVF_PQ = "IVF_PQ"
    SCANN = "SCANN"
    IVF_SQ8 = "IVF_SQ8"
    IVF_RABITQ = "IVF_RABITQ"
    BIN_FLAT = "BIN_FLAT"
    BIN_IVF_FLAT = "BIN_IVF_FLAT"
    HNSW = "HNSW"
    HNSW_SQ = "HNSW_SQ"
    HNSW_PQ = "HNSW_PQ"
    HNSW_PRQ = "HNSW_PRQ"
    DISKANN = "DISKANN"
    SPARSE_INVERTED_INDEX = "SPARSE_INVERTED_INDEX"
    SPARSE_WAND = "SPARSE_WAND"
    INVERTED = "INVERTED"
    STL_SORT = "STL_SORT"
    TRIE = "TRIE"
    AUTOINDEX = "AUTOINDEX"
```

**常量：**

- **GPU_BRUTE_FORCE**

    将索引类型设置为 **GPU_BRUTE_FORCE**。仅适用于 GPU 索引。

- **GPU_IVF_FLAT**

    将索引类型设置为 **GPU_IVF_FLAT**。仅适用于 GPU 索引。

- **GPU_IVF_PQ**

    将索引类型设置为 **GPU_IVF_PQ**。仅适用于 GPU 索引。

- **GPU_CAGRA**

    将索引类型设置为 **GPU_CAGRA**。仅适用于 GPU 索引。

- **FLAT**

    将索引类型设置为 **FLAT**。

- **IVF_FLAT**

    将索引类型设置为 **IVF_FLAT**。

- **IVF_PQ**

    将索引类型设置为 **IVF_PQ**。

- **SCANN**

    将索引类型设置为 **SCANN**。

- **IVF_SQ8**

    将索引类型设置为 **IVF_SQ8**。

- **IVF_RABITQ**

    将索引类型设置为 **IVF_RABITQ**。

- **BIN_FLAT**

    将索引类型设置为 **BIN_FLAT**。仅适用于二进制向量。

- **BIN_IVF_FLAT**

    将索引类型设置为 **BIN_IVF_FLAT**。仅适用于二进制向量。

- **HNSW**

    将索引类型设置为 **HNSW**。

- **HNSW_SQ**

    将索引类型设置为 **HNSW_SQ**。

- **HNSW_PQ**

    将索引类型设置为 **HNSW_PQ**。

- **HNSW_PRQ**

    将索引类型设置为 **HNSW_PRQ**。

- **DISKANN**

    将索引类型设置为 **DISKANN**。

- **SPARSE_INVERTED_INDEX**

    将索引类型设置为 **SPARSE_INVERTED_INDEX**。仅适用于稀疏向量。

- **SPARSE_WAND**

    将索引类型设置为 **SPARSE_WAND**。仅适用于稀疏向量。

- **INVERTED**

    将索引类型设置为 **INVERTED**。仅适用于标量字段。

- **STL_SORT**

    将索引类型设置为 **STL_SORT**。仅适用于标量字段。

- **TRIE**

    将索引类型设置为 **TRIE**。仅适用于 VarChar 标量字段。

- **AUTOINDEX**

    将索引类型设置为 **AUTOINDEX**。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType, IndexType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Set up a schema
schema = client.create_schema(auto_id=False, enable_dynamic_field=False)
schema.add_field(field_name="my_id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)

# Prepare index parameters
index_params = client.prepare_index_params()

# Add an index using an IndexType constant
index_params.add_index(
    field_name="my_vector",
    index_type=IndexType.AUTOINDEX,
    metric_type="L2",
)

# Create the collection with the index
client.create_collection(
    collection_name="customized_setup",
    schema=schema,
    index_params=index_params,
)
```
