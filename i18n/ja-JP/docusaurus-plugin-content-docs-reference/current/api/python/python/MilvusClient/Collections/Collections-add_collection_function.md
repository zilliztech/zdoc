---
title: "add_collection_function() | Python"
slug: /python/python/Collections-add_collection_function
sidebar_label: "add_collection_function()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、コレクションに新しい関数を追加します。関数を使用すると、BM25 スコアリングや埋め込み生成などのカスタム処理ロジックを定義できます。 | Python"
type: docx
token: SHnzddV1yo6yO3xCxJpcztCCnsw
sidebar_position: 21
keywords: 
  - ベクトル埋め込みとは
  - ベクトルデータベースのチュートリアル
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - zilliz
  - zilliz cloud
  - クラウド
  - add_collection_function()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# add_collection_function()

<Admonition type="warning" icon="🚧" title="Warning">

**PyMilvus v3.0.1 以降では非推奨です。**

このメソッドは、Milvus 3.0 以降では関数を個別に追加することがサポートされていないため、非推奨です。代わりに、関数を出力フィールドおよびインデックスと共に追加する [`add_function_field()`](./Collections-add_function_field) を使用してください。

</Admonition>

この操作では、コレクションに新しい関数を追加します。関数を使用すると、BM25 スコアリングや埋め込み生成などのカスタム処理ロジックを定義できます。

<Admonition type="info" icon="📘" title="Notes">

これは外部コレクションには適用されません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.add_collection_function(
    collection_name: str,
    function: Function,
    timeout: float = None,
    **kwargs
)
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    コレクションの名前です。

- **[function](./Function-Function)**（*[Function](./Function-Function)*）

    **[必須]**

    追加する関数のスキーマです。これは、関数名、タイプ、入力フィールド、出力フィールド、およびパラメーターを定義する `Function` オブジェクトです。

- **timeout**（*float* | *None*）

    この操作のタイムアウト期間です。これを **None** に設定すると、何らかの応答が到着した場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

- **kwargs**（*dict*）

    省略可能な追加パラメーターです。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, Function, FunctionType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

bm25_function = Function(
    name="bm25",
    function_type=FunctionType.BM25,
    input_field_names=["text"],
    output_field_names=["sparse_vector"],
)

client.add_collection_function(
    collection_name="my_collection",
    function=bm25_function,
)
```
