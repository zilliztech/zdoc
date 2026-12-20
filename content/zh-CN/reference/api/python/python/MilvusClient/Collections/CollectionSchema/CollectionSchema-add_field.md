---
title: "add_field() | Python"
slug: /python/python/CollectionSchema-add_field
sidebar_label: "add_field()"
beta: NEAR DEPRECATE
added_since: Inherit
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会向 Collection 的 Schema 中添加一个字段。 | Python"
type: docx
token: N3Fbd0ZZVoFo8DxJ9r8cNgcCnOd
sidebar_position: 1
keywords: 
  - 音频相似性搜索
  - 弹性向量 Database
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - add_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# add_field()

此操作会向 Collection 的 Schema 中添加一个字段。

## 请求语法\{#request-syntax}

```python
add_field(
    field_name: str,
    datatype: DataType,
    **kwargs
)
```

**参数：**

- **field_name** （*string*）

    **[必需]**

    字段的名称。

- **[datatype](./Collections-DataType)** （*[DataType](./Collections-DataType)*）

    **[必需]**

    字段的数据类型。

    为不同字段选择数据类型时，可以从以下选项中选择：

    - 主键字段：使用 **DataType.INT64** 或 **DataType.VARCHAR**。

    - 标量字段：可以从多种选项中选择，包括：

        - **DataType.BOOL**,

        - **DataType.INT8**,

        - **DataType.INT16**,

        - **DataType.INT32**,

        - **DataType.INT64**,

        - **DataType.FLOAT**,

        - **DataType.DOUBLE**,

        - **DataType.VARCHAR**,

        - **DataType.TEXT**

    - 复合字段：可以从多种选项中选择，包括：

        - **DataType.JSON**

        - **DataType.ARRAY**

    - 向量字段：选择 **DataType.BINARY_VECTOR**、**DataType.FLOAT_VECTOR**、**DataType.FLOAT16_VECTOR**、**DataType.BFLOAT16_VECTOR**、**DataType.SPARSE_FLOAT_VECTOR** 或 **DataType.INT8_VECTOR**。

- **is_primary** （*bool*）

    当前字段是否为 Collection 中的主字段。

    此参数不适用于外部 Collection。

    <Admonition type="info" icon="📘" title="Notes">
    
    - 每个 Collection 只有一个主字段。
    
    - 主字段的类型应为 **DataType.INT64** 或 **DataType.VARCHAR**。
    
    </Admonition>

- **max_length** （*int*）

    允许插入的字符串的最大字节长度。请注意，多字节字符（例如 Unicode 字符）每个可能占用多个字节，因此请确保插入字符串的字节长度不超过指定上限。取值范围：[1, 65,535]。

    对于 DataType.VARCHAR 字段，此参数为必填项。对于 DataType.TEXT 字段，请省略此参数。

- **element_type** （*str*）

    字段值中元素的数据类型。

    对于 **DataType.ARRAY** 字段，此参数为必填项。

- **max_capacity** （*int*）

    Array 字段值中的元素数量。

    对于 **DataType.ARRAY** 字段，此参数为必填项。

- **dim** （*int*）

    向量嵌入的维度。该值应为大于 1 的整数。

    对于 **DataType.FLOAT_VECTOR**、**DataType.BINARY_VECTOR**、**DataType.FLOAT16_VECTOR** 或 **DataType.BFLOAT16_VECTOR** 类型的字段，此参数为必填项。如果使用 **DataType.SPARSE_FLOAT_VECTOR**，请省略此参数。

- **is_partition_key** （*bool*）

    当前字段是否用作 Partition 键。每个 Collection 可以有一个 Partition 键。

    此参数不适用于 Milvus Lite。有关 Milvus Lite 限制的更多信息，请参见 [运行 Milvus Lite](https://milvus.io/docs/milvus_lite.md)。

    此参数不适用于外部 Collection。

    <Admonition type="info" icon="📘" title="Notes">
    
    为便于实现面向 Partition 的多租户，您可以将字段设置为 Partition 键字段，以便 Milvus 对该字段值进行哈希，并相应地将 Entity 分配到指定数量的 Partition 中。
    
    检索 Entity 时，请确保在布尔表达式中使用 Partition 键字段，以筛选出具有特定字段值的 Entity。
    
    有关详细信息，请参见 [使用 Partition 键](https://milvus.io/docs/use-partition-key) 和 [多租户](https://milvus.io/docs/multi_tenancy.md)。

    </Admonition>

- **is_clustering_key** （*bool*）

    当前字段是否用作聚类键。每个 Collection 可以有一个 Partition 键。您还可以将 Partition 键用作聚类键。有关详细信息，请参见 Clustering Compaction。

    此参数不适用于外部 Collection。

- **mmap_enabled** （*bool*）

    Milvus 是否将字段数据映射到内存中，而不是将其完全加载。有关详细设置，请参见 MMap-enabled Data Storage。

- **warmup** （*str*）

    Tiered Storage 模式下此字段原始数据的预热策略。此设置会覆盖 Collection 级和集群级的预热默认值。可选值：

    - **sync**：在 Segment 可查询之前预加载字段数据。适用于频繁访问且首次查询延迟至关重要的字段。

    - **disable**：跳过预加载；数据会在首次访问时按需获取。适用于大型或访问不频繁的字段，以减少加载时间。

    有关详细信息，请参见 [预热](https://milvus.io/docs/warm-up.md)。

- **nullable** （*bool*）

    此布尔参数用于指定字段是否可以接受 null 值。有效值：

    - **True**：字段可以包含 null 值，表示该字段为可选字段，允许条目缺失数据。

    - **False**（默认值）：每个 Entity 都必须包含有效值；不允许数据缺失，因此该字段为必填字段。

    有关更多信息，请参见 [可空与默认值](https://milvus.io/docs/nullable-and-default.md)。

- **default_value** （*[DataType](./Collections-DataType)*）

    创建 Collection 的 Schema 时，为其中的特定字段设置默认值。当您希望某些字段即使在数据插入期间未显式提供值也拥有初始值时，此参数特别有用。

- **analyzer_params** （*dict*）

    为文本处理配置 Analyzer，特别适用于 `DataType.VARCHAR` 或 `DataType.TEXT` 字段。此参数用于配置分词器和过滤器设置，尤其适用于关键词匹配或全文搜索所使用的文本字段。根据 Analyzer 的类型，可以通过以下任一方法进行配置：

    - 内置 Analyzer

        ```python
        analyzer_params = {
            "type": "standard" # Uses the standard built-in analyzer
        }
        ```

        - `type` （*str*）

            Milvus 内置的预配置 Analyzer 类型，只需指定其名称即可开箱即用。可选值：`standard`、`english` 和 `chinese`。有关更多信息，请参见 [标准 Analyzer](https://milvus.io/docs/standard-analyzer.md)、[英文 Analyzer](https://milvus.io/docs/english-analyzer.md) 和 [中文 Analyzer](https://milvus.io/docs/chinese-analyzer.md)。

    - 自定义 Analyzer

        ```python
        analyzer_params = {
            "tokenizer": "standard",
            "filter": ["lowercase"],
        }
        ```

        - `tokenizer` （*str*）

            定义分词器类型。可选值：`standard`（默认值）、`whitespace` 和 `jieba`。有关更多信息，请参见 [标准分词器](https://milvus.io/docs/standard-tokenizer.md)、[空白字符分词器](https://milvus.io/docs/whitespace-tokenizer.md) 和 [Jieba 分词器](https://milvus.io/docs/jieba-tokenizer.md)。

        - `filter` （*Union[List[str], List[dict]*）

            列出用于优化分词器所生成词元的过滤器，可选择内置过滤器和自定义过滤器。有关更多信息，请参见 [仅字母数字过滤器](https://milvus.io/docs/alphanumonly-filer.md) 等。

    此参数不适用于外部 Collection。

- **multi_analyzer_params** （*dict*）

    为多语言 Collection 配置特定语言的文本 Analyzer。此参数使系统能够根据文档语言应用不同的 Analyzer，从而显著提高跨多种语言的文本搜索准确性。有关更多信息，请参见 [多语言 Analyzer](https://milvus.io/docs/multi-language-analyzers.md)。

    ```python
    multi_analyzer_params = {
        "analyzers": {
            "<analyzer_name>": <analyzer_config>,
            "<analyzer_name>": <analyzer_config>,
            "default": <default_analyzer_config>  # Required
        },
        "by_field": "<language_field_name>",
        "alias": {  # Optional
            "<alias>": "<analyzer_name>"
        }
    }
    ```

    此参数不适用于外部 Collection。

- **enable_analyzer** （*bool*）

    是否为指定的 VARCHAR 或 TEXT 字段启用文本分析。设置为 True 时，Milvus 将使用文本 Analyzer 对字段的文本内容进行分词和过滤。

    此参数不适用于外部 Collection。

- **enable_match** （*bool*）

    是否为指定的 `VARCHAR` 字段启用关键词匹配。设置为 `True` 时，Milvus 会为该字段创建倒排索引，从而实现快速高效的关键词查找。`enable_match` 与 `enable_analyzer` 配合使用，可提供结构化的基于词项的文本搜索，其中 `enable_analyzer` 负责分词，`enable_match` 负责对这些词元执行搜索操作。

    此参数不适用于外部 Collection。

- **external_field** （*string*）

    当前字段映射到的外部数据文件中的字段名称。

**返回类型：**

*[CollectionSchema](./CollectionSchema-CollectionSchema)*

**返回：**

一个 **[CollectionSchema](./CollectionSchema-CollectionSchema)** 对象包含已添加到 Schema 中的字段。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import DataType, FieldSchema, CollectionSchema

# Create the primary key field and the vector field
primary_key = FieldSchema(name="id", dtype=DataType.INT64, is_primary=True)
vector = FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=768)

schema = CollectionSchema(
    fields=[primary_key, vector]
)

# Add a scalar field to the schema
schema.add_field(
    field_name="scalar_01",
    datatype=DataType.INT32
)

# Add a TEXT field for long source content
schema.add_field(
    field_name="content",
    datatype=DataType.TEXT,
    enable_analyzer=True
)

# {
#     'auto_id': False, 
#     'description': '', 
#     'fields': [
#         {
#             'name': 'id', 
#             'description': '', 
#             'type': <DataType.INT64: 5>, 
#             'is_primary': True, 
#             'auto_id': False
#         }, 
#         {
#             'name': 'vector', 
#             'description': '', 
#             'type': <DataType.FLOAT_VECTOR: 101>, 
#             'params': {'dim': 768}
#        }, 
#        {
#             'name': 'scalar_01', 
#             'description': '', 
#             'type': <DataType.INT32: 4>
#        }
#     ]
# }
```
