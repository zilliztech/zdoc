---
title: "drop_collection_function() | Python"
slug: /python/python/Collections-drop_collection_function
sidebar_label: "drop_collection_function()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、コレクションから既存の関数を削除します。 | Python"
type: docx
token: MFoOd3DJEoRgbnxgAOdcVlecnQc
sidebar_position: 24
keywords: 
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - NN 検索
  - LLM 評価
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_collection_function()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_collection_function()

<Admonition type="warning" icon="🚧" title="Warning">

**PyMilvus v3.0.1 以降では非推奨です。**

このメソッドは、Milvus 3.0 以降では関数を個別に削除することがサポートされていないため、非推奨です。代わりに、関数の出力フィールドとそのインデックスも削除する [`drop_function_field()`](./Collections-drop_function_field) を使用してください。

</Admonition>

この操作では、コレクションから既存の関数を削除します。

<Admonition type="info" icon="📘" title="Notes">

これは外部コレクションには適用されません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.drop_collection_function(
    collection_name: str,
    function_name: str,
    timeout: float = None,
    **kwargs
)
```

**パラメーター：**

- **collection_name**（*str*）

    **[必須]**

    コレクションの名前です。

- **function_name**（*str*）

    **[必須]**

    削除する関数の名前です。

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
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.drop_collection_function(
    collection_name="my_collection",
    function_name="bm25",
)
```
