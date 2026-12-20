---
title: "alter_alias() | Python"
slug: /python/python/Collections-alter_alias
sidebar_label: "alter_alias()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、あるコレクションのエイリアスを別のコレクションに再割り当てします。 | Python"
type: docx
token: CBc3d1mrdoYqmDxe4Kcc9zxAnzh
sidebar_position: 1
keywords: 
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - alter_alias()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# alter_alias()

この操作は、あるコレクションのエイリアスを別のコレクションに再割り当てします。

## リクエスト構文\{#request-syntax}

```python
alter_alias(
    collection_name: str,
    alias: str,
    timeout: float | None
) -> None
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    エイリアスを再割り当てする対象のコレクションの名前です。

- **alias** (*str*)

    **[必須]**

    コレクションのエイリアスです。なお、このエイリアスは事前に存在している必要があります。

    <Admonition type="info" icon="📘" title="Notes">
    
    コレクションエイリアスは、コレクションに付ける追加の名前です。コレクションエイリアスは、コードに一切変更を加えずにアプリケーションを新しいコレクションに切り替えたい場合に便利です。
    
    Milvus では、コレクションエイリアスはグローバルに一意な識別子です。1つのエイリアスは、厳密に1つのコレクションにのみ割り当てることができます。逆に、1つのコレクションは複数のエイリアスを持つことができます。
    
    以下は、あるコレクションのエイリアスを別のコレクションに再割り当てする例です：
    
    `collection_1` と `collection_2` の2つのコレクションがあるとします。また、`bob` という名前のコレクションエイリアスがあり、これはもともと `collection_1` に割り当てられていました：
    
    - `collection_1` のエイリアス = ["bob"]
    
    - `collection_2` のエイリアス = []
    
    `alter_alias("collection_2", "bob")` を呼び出した後：
    
    - `collection_1` のエイリアス = []
    
    - `collection_2` のエイリアス = ["bob"]
    
    </Admonition>

- **timeout** (*float* | *None*)  

    この操作のタイムアウト時間です。 

    この値を **None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、特に指定したエイリアスが存在しない場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create two collections
client.create_collection(collection_name="test_collection_1", dimension=5)
client.create_collection(collection_name="test_collection_2", dimension=5)

# 3. Create an alias for the collection
client.create_alias(collection_name="test_collection_1", alias="test")

# 4. Reassign the alias to the other collection
client.alter_alias(collection_name="test_collection_2", alias="test")
```

## 関連メソッド\{#related-methods}

- [create_alias()](./Collections-create_alias)

- [describe_alias()](./Collections-describe_alias)

- [drop_alias()](./Collections-drop_alias)

- [list_aliases()](./Collections-list_aliases)

