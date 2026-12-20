---
title: "LexicalHighlighter | Python"
slug: /python/python/Highlighter-LexicalHighlighter
sidebar_label: "LexicalHighlighter"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "LexicalHighlighter 用于配置搜索结果中文本字段的后处理词项高亮。高亮功能使用可自定义的标签标注匹配范围，并可返回基于片段的摘录，以提升可读性和 UI 渲染效果。它不会影响检索、过滤、排序或评分。 | Python"
type: docx
token: WytXd3BYFo2bY2xDrRIcCcoXnb0
sidebar_position: 1
keywords: 
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - Zilliz
  - Zilliz Cloud
  - 云
  - LexicalHighlighter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# LexicalHighlighter

**LexicalHighlighter** 用于配置搜索结果中文本字段的后处理词项高亮。高亮功能使用可自定义的标签标注匹配范围，并可返回基于片段的摘录，以提升可读性和 UI 渲染效果。它不会影响检索、过滤、排序或评分。

```python
class pymilvus.LexicalHighlighter
```

## 构造函数\{#constructor}

初始化用于搜索和标量过滤的高亮器配置。

```python
LexicalHighlighter(
    highlight_query: Optional[List] = None,
    highlight_search_text: Optional[bool] = None,
    pre_tags: Optional[List[str]] = None,
    post_tags: Optional[List[str]] = None,
    fragment_offset: Optional[int] = None,
    fragment_size: Optional[int] = None,
)
```

**参数：**

- **highlight_query**（*list[dict]*）
定义基于文本的过滤器中哪些查询词项会被高亮。每个条目必须是一个字典：

    ```python
    [
        {"type": "<QueryType>", "field": "<text field name>", "text": "<terms to highlight>"},
        {...},
    ]
    ```

    如果未设置，则不会高亮任何过滤词项。

    有关详细信息，请参见 [文本高亮器](https://milvus.io/docs/text-highlighter.md)。

- **highlight_search_text**（*bool*）
是否高亮 BM25 全文搜索中使用的搜索词。如果为 True，则使用 BM25 查询词作为高亮词的来源。如果未设置，则不会高亮 BM25 搜索词。

- **pre_tags**（*list[str]*）
在返回的高亮结果中插入到每个匹配词项之前的标签。支持普通字符串（例如 `{`）或 HTML 安全标记（例如 `<em>`、`<mark>`）。如果提供多个标签，则会按匹配顺序轮换使用这些标签。

- **post_tags**（*list[str]*）
在每个匹配词项之后插入的标签，与 `pre_tags` 配对使用。如果提供多个标签，轮换顺序与 pre_tags 相同。

- **fragment_offset**（*int*）
返回基于片段的输出时，在第一个高亮匹配项之前保留的前置上下文字符数。默认行为是不保留额外的前置上下文。

- **fragment_size**（*int*）
每个返回片段的最大长度（以字符为单位）。高亮器会将片段长度大致限制为该大小。

- **num_of_fragments**（*int*）
每个文本值返回的最大片段数。如果未设置，则默认返回多个片段（实现默认值；典型值请参见示例）。

**返回类型：**

*LexicalHighlighter*

**返回：**

一个 **LexicalHighlighter** 对象。

## 示例\{#examples}

在 BM25 全文搜索中高亮搜索词：

```python
from pymilvus import MilvusClient, DataType, Function, FunctionType, LexicalHighlighter

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection with a BM25 function and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="text", datatype=DataType.VARCHAR, max_length=512, enable_analyzer=True, enable_match=True)
schema.add_field(field_name="sparse_vector", datatype=DataType.SPARSE_FLOAT_VECTOR)
schema.add_function(Function(name="bm25", function_type=FunctionType.BM25, input_field_names=["text"], output_field_names=["sparse_vector"]))
client.create_collection(collection_name="your_collection", schema=schema)
index_params = client.prepare_index_params()
index_params.add_index(field_name="sparse_vector", index_type="SPARSE_INVERTED_INDEX", metric_type="BM25")
client.create_index(collection_name="your_collection", index_params=index_params)
client.insert(collection_name="your_collection", data=[{"id": i, "text": "test document number %d" % i} for i in range(5)])
client.load_collection(collection_name="your_collection")

highlighter = LexicalHighlighter(
    pre_tags=["{"],
    post_tags=["}"],
    highlight_search_text=True,
)

results = client.search(
    collection_name="your_collection",
    data=["test"],                 # BM25 query term
    anns_field="sparse_vector",
    limit=10,
    search_params={"metric_type": "BM25", "params": {"drop_ratio_search": 0.0}},
    output_fields=["text"],
    highlighter=highlighter,
)
```

在 Text Match 中高亮查询词：

```python
from pymilvus import MilvusClient, DataType, Function, FunctionType, LexicalHighlighter

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection with a BM25 function and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="text", datatype=DataType.VARCHAR, max_length=512, enable_analyzer=True, enable_match=True)
schema.add_field(field_name="sparse_vector", datatype=DataType.SPARSE_FLOAT_VECTOR)
schema.add_function(Function(name="bm25", function_type=FunctionType.BM25, input_field_names=["text"], output_field_names=["sparse_vector"]))
client.create_collection(collection_name="your_collection", schema=schema)
index_params = client.prepare_index_params()
index_params.add_index(field_name="sparse_vector", index_type="SPARSE_INVERTED_INDEX", metric_type="BM25")
client.create_index(collection_name="your_collection", index_params=index_params)
client.insert(collection_name="your_collection", data=[{"id": i, "text": "my doc with important terms"} for i in range(3)])
client.load_collection(collection_name="your_collection")

highlighter = LexicalHighlighter(
    pre_tags=["<mark>"],
    post_tags=["</mark>"],
    highlight_query=[{"type": "TextMatch", "field": "text", "text": "my doc"}],
)

results = client.search(
    collection_name="your_collection",
    data=["test"],                 # BM25 can be combined
    anns_field="sparse_vector",
    limit=10,
    search_params={"metric_type": "BM25", "params": {"drop_ratio_search": 0.0}},
    output_fields=["text"],
    highlighter=highlighter,
)
```
