---
title: "with_query() | Python"
slug: /python/python/Highlighter-with_query
sidebar_label: "with_query()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "向 `LexicalHighlighter` 配置添加查询词项定义，用于高亮由过滤表达式（例如 TEXTMATCH）匹配的文本。这会向 `highlightquery` 增加一个条目，描述要高亮的字段和词项，以及产生这些词项的过滤类型。高亮作为后处理运行，不会影响检索、过滤、排序或评分。 | Python"
type: docx
token: SzT2dS1cko3x0RxjkAEcMJLwnlf
sidebar_position: 3
keywords: 
  - 向量 Database
  - IVF
  - knn
  - 图像搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - with_query()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# with_query()

向 `LexicalHighlighter` 配置添加查询词项定义，用于高亮由过滤表达式（例如 TEXT_MATCH）匹配的文本。这会向 `highlight_query` 增加一个条目，描述要高亮的字段和词项，以及产生这些词项的过滤类型。高亮作为后处理运行，不会影响检索、过滤、排序或评分。

## 请求语法\{#request-syntax}

```python
with_query(
    field: str,
    text: str,
    query_type: str
)
```

**参数：**

- **field** (*str*)
目标文本字段的名称，当过滤表达式找到匹配项时，应标注该字段的内容。必须对应于 Collection 的 Schema 中的 **VARCHAR** 文本字段。

- **text** (*str*)
要从过滤表达式中高亮的词项或短语。例如，**"my doc"** 将高亮指定字段中 **"my"** 和 **"doc"** 的匹配项。

- **query_type** (*str*)
提供要高亮词项的过滤类型。对于基于文本的过滤，请使用 **"TextMatch"** 以对应 **TEXT_MATCH** 条件。

**返回类型：**

*None*

**返回：**

*None*

## 示例\{#example}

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
)

highlighter.with_query(field="text", text="my doc", query_type="TextMatch")

results = client.search(
    collection_name="your_collection",
    data=["test"],
    anns_field="sparse_vector",
    limit=10,
    search_params={"metric_type": "BM25", "params": {"drop_ratio_search": 0.0}},
    output_fields=["text"],
    highlighter=highlighter,
)
```
