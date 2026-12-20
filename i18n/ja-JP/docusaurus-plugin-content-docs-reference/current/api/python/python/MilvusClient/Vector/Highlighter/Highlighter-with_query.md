---
title: "with_query() | Python"
slug: /python/python/Highlighter-with_query
sidebar_label: "with_query()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "フィルタリング式（例：TEXTMATCH）に一致したテキストをハイライトするために、`LexicalHighlighter` 設定にクエリ用語の定義を追加します。これにより、`highlightquery` に、ハイライトするフィールドと用語、およびそれらを生成したフィルタータイプを記述するエントリーが 1 件追加されます。ハイライトは後処理として実行され、取得、フィルタリング、ランキング、スコアリングには影響しません。 | Python"
type: docx
token: SzT2dS1cko3x0RxjkAEcMJLwnlf
sidebar_position: 3
keywords: 
  - ベクトルデータベース
  - IVF
  - knn
  - 画像検索
  - zilliz
  - zilliz cloud
  - クラウド
  - with_query()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# with_query()

`LexicalHighlighter` 設定にクエリ用語の定義を追加し、フィルタリング式（例：TEXT_MATCH）に一致したテキストをハイライトします。これにより、`highlight_query` に、ハイライトするフィールドと用語、およびそれらを生成したフィルタータイプを記述するエントリーが 1 件追加されます。ハイライトは後処理として実行され、取得、フィルタリング、ランキング、スコアリングには影響しません。

## リクエスト構文\{#request-syntax}

```python
with_query(
    field: str,
    text: str,
    query_type: str
)
```

**パラメーター：**

- **field**（*str*）
フィルタリング式で一致が見つかった場合に、内容に注釈を付ける対象のテキストフィールド名です。コレクションスキーマ内の **VARCHAR** テキストフィールドに対応している必要があります。

- **text**（*str*）
フィルタリング式からハイライトする用語またはフレーズです。たとえば、**"my doc"** は、指定したフィールド内の **"my"** と **"doc"** の一致をハイライトします。

- **query_type**（*str*）
ハイライトする用語を提供するフィルタリングタイプです。テキストベースのフィルタリングでは、**TEXT_MATCH** 条件に対応する **"TextMatch"** を使用します。

**戻り値の型：**

*None*

**戻り値：**

*None*

## 例\{#example}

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
