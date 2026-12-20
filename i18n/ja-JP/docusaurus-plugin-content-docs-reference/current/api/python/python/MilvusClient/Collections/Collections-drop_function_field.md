---
title: "drop_function_field() | Python"
slug: /python/python/Collections-drop_function_field
sidebar_label: "drop_function_field()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作では、既存のコレクションから関数フィールドを削除します。これにより、バインドされた関数、フィールド、およびその基盤となるインデックスが削除されます。 | Python"
type: docx
token: UxyedGPErolaikxcssgc2IF1nAh
sidebar_position: 7
keywords: 
  - LLM ハルシネーション
  - ハイブリッド検索
  - 字句検索
  - 最近傍検索
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_function_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_function_field()

この操作では、コレクションから関数とその出力フィールドを削除します。出力フィールドとそのインデックスは、関数とともに削除されます。

<Admonition type="info" icon="📘" title="Notes">

これは外部コレクションには適用されません。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.drop_function_field(
    collection_name: str,
    function_name: str,
    timeout: Optional[float] = None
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

client.drop_function_field(
    collection_name="my_collection",
    function_name="bm25",
)
```

## 関連メソッド\{#related-methods}

- [add_function_field()](./Collections-add_function_field)

- [alter_collection_function()](./Collections-alter_collection_function)
