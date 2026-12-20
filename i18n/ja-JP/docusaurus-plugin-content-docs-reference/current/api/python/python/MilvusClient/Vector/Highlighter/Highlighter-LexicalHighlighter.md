---
title: "LexicalHighlighter | Python"
slug: /python/python/Highlighter-LexicalHighlighter
sidebar_label: "LexicalHighlighter"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"LexicalHighlighter は、検索結果のテキストフィールドに対する後処理の用語ハイライトを設定します。ハイライトは、カスタマイズ可能なタグを使用して一致した範囲に注釈を付け、読みやすさと UI レンダリングを向上させるためのフラグメントベースのスニペットを返すことができます。取得、フィルタリング、ランキング、スコアリングには影響しません。 | Python"
type: docx
token: WytXd3BYFo2bY2xDrRIcCcoXnb0
sidebar_position: 1
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - クラウド
  - LexicalHighlighter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# LexicalHighlighter

**LexicalHighlighter** は、検索結果のテキストフィールドに対する後処理の用語ハイライトを設定します。ハイライトは、カスタマイズ可能なタグを使用して一致した範囲に注釈を付け、読みやすさと UI レンダリングを向上させるためのフラグメントベースのスニペットを返すことができます。取得、フィルタリング、ランキング、スコアリングには影響しません。

```python
class pymilvus.LexicalHighlighter
```

## コンストラクター\{#constructor}

検索およびスカラーフィルタリングで使用するハイライター設定を初期化します。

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

**パラメーター：**

- **highlight_query** (*list[dict]*)
テキストベースのフィルターで指定されたクエリ語のうち、ハイライトする語を定義します。各エントリは dict である必要があります：

    ```python
    [
        {"type": "<QueryType>", "field": "<text field name>", "text": "<terms to highlight>"},
        {...},
    ]
    ```

    未設定の場合、フィルタリング用語はハイライトされません。

    詳細については、[Text Highlighter](https://milvus.io/docs/text-highlighter.md) を参照してください。

- **highlight_search_text** (*bool*)
BM25 全文検索で使用される検索語をハイライトするかどうかを指定します。True の場合、BM25 クエリ語がハイライト対象語のソースとして使用されます。未設定の場合、BM25 検索語はハイライトされません。

- **pre_tags** (*list[str]*)
返されるハイライトで、一致した各用語の前に挿入されるタグです。プレーン文字列（例：`{`）または HTML セーフなマーカー（例：`<em>`、`<mark>`）をサポートします。複数のタグを指定した場合、タグは一致した順序に従ってローテーションされます。

- **post_tags** (*list[str]*)
一致した各用語の後に挿入されるタグで、`pre_tags` とペアで使用します。複数のタグを指定した場合、ローテーションは pre_tags と同じ順序に従います。

- **fragment_offset** (*int*)
フラグメントベースの出力を返すときに、最初にハイライトされた一致箇所の前に保持する先行コンテキストの文字数です。デフォルトの動作では、追加の先行コンテキストは保持されません。

- **fragment_size** (*int*)
返される各フラグメントの最大長（文字数）です。ハイライターは、フラグメントの長さをこのサイズ程度に制限します。

- **num_of_fragments** (*int*)
テキスト値ごとに返すフラグメントの最大数です。未設定の場合、デフォルトは複数のフラグメントです（実装のデフォルトです。一般的な値については、例を参照してください）。

**戻り値の型：**

*LexicalHighlighter*

**戻り値：**

**LexicalHighlighter** オブジェクトです。

## 例\{#examples}

BM25 全文検索で検索語をハイライトします。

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

Text Match でクエリ語をハイライトします。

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
