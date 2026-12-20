---
title: "drop_index_properties() | Python"
slug: /python/python/Management-drop_index_properties
sidebar_label: "drop_index_properties()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、指定したインデックスのプロパティを削除します。 | Python"
type: docx
token: M2kXd5zWSoMIOnxXWamcgCkznih
sidebar_position: 15
keywords: 
  - Milvus ベンチマーク
  - マネージド Milvus
  - Serverless ベクトルデータベース
  - Milvus オープンソース
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_index_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_index_properties()

この操作は、指定したインデックスのプロパティを削除します。

## リクエスト構文\{#request-syntax}

```python
drop_index_properties(
    self,
    collection_name: str,
    index_name: str,
    property_keys: List[str],
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **collection_name** (*str*)

    対象コレクションの名前です。

- **index_name** (*str*)

    削除するインデックスファイルの名前です。

- **property_keys** (*List[str]*)

    削除するプロパティ名のリストです。指定可能なプロパティは以下の通りです。

    - `mmap.enabled`

- **timeout** (*Optional[float]*)

    この操作のタイムアウト時間です。

    これを None に設定すると、何らかの応答が到着するか、何らかのエラーが発生した時点でこの操作がタイムアウトすることを示します。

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

# 1. Create a milvus client
client = MilvusClient(
    uri="https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530",
    token="user:password"
)

client.drop_index_properties(
    collection_name="collection_name",
    index_name="my_vector", 
    property_keys = ["mmap.enabled"]
)
```

