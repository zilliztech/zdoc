---
title: "IndexType | Python"
slug: /python/python/Collections-IndexType
sidebar_label: "IndexType"
beta: false
added_since: Inherit
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"これは、以下の定数を提供する列挙型です。 | Python"
type: docx
token: SlrCd1GEbooMh2xLylZc6Oirnrc
sidebar_position: 15
keywords: 
  - 自然言語処理
  - ニューラルネットワーク
  - ディープラーニング
  - ナレッジベース
  - zilliz
  - zilliz cloud
  - クラウド
  - IndexType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# IndexType

これは、以下の定数を提供する列挙型です。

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

**定数：**

- **GPU_BRUTE_FORCE**

    インデックスタイプを **GPU_BRUTE_FORCE** に設定します。GPU インデックスにのみ適用されます。

- **GPU_IVF_FLAT**

    インデックスタイプを **GPU_IVF_FLAT** に設定します。GPU インデックスにのみ適用されます。

- **GPU_IVF_PQ**

    インデックスタイプを **GPU_IVF_PQ** に設定します。GPU インデックスにのみ適用されます。

- **GPU_CAGRA**

    インデックスタイプを **GPU_CAGRA** に設定します。GPU インデックスにのみ適用されます。

- **FLAT**

    インデックスタイプを **FLAT** に設定します。

- **IVF_FLAT**

    インデックスタイプを **IVF_FLAT** に設定します。

- **IVF_PQ**

    インデックスタイプを **IVF_PQ** に設定します。

- **SCANN**

    インデックスタイプを **SCANN** に設定します。

- **IVF_SQ8**

    インデックスタイプを **IVF_SQ8** に設定します。

- **IVF_RABITQ**

    インデックスタイプを **IVF_RABITQ** に設定します。

- **BIN_FLAT**

    インデックスタイプを **BIN_FLAT** に設定します。バイナリベクトルにのみ適用されます。

- **BIN_IVF_FLAT**

    インデックスタイプを **BIN_IVF_FLAT** に設定します。バイナリベクトルにのみ適用されます。

- **HNSW**

    インデックスタイプを **HNSW** に設定します。

- **HNSW_SQ**

    インデックスタイプを **HNSW_SQ** に設定します。

- **HNSW_PQ**

    インデックスタイプを **HNSW_PQ** に設定します。

- **HNSW_PRQ**

    インデックスタイプを **HNSW_PRQ** に設定します。

- **DISKANN**

    インデックスタイプを **DISKANN** に設定します。

- **SPARSE_INVERTED_INDEX**

    インデックスタイプを **SPARSE_INVERTED_INDEX** に設定します。スパースベクトルにのみ適用されます。

- **SPARSE_WAND**

    インデックスタイプを **SPARSE_WAND** に設定します。スパースベクトルにのみ適用されます。

- **INVERTED**

    インデックスタイプを **INVERTED** に設定します。スカラーフィールドにのみ適用されます。

- **STL_SORT**

    インデックスタイプを **STL_SORT** に設定します。スカラーフィールドにのみ適用されます。

- **TRIE**

    インデックスタイプを **TRIE** に設定します。VarChar スカラーフィールドにのみ適用されます。

- **AUTOINDEX**

    インデックスタイプを **AUTOINDEX** に設定します。

## 例\{#example}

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
