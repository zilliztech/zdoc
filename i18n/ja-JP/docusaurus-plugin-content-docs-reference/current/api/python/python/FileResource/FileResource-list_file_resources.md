---
title: "list_file_resources() | Python"
slug: /python/python/FileResource-list_file_resources
sidebar_label: "list_file_resources()"
beta: PRIVATE
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"Milvus クラスターに現在登録されているすべてのファイルリソースを返します。各エントリは、`addfileresource()` を介してリソースが登録された際の `name` と、そのリソースが指す `path`（構成されたオブジェクトストア内のオブジェクトキー）を公開する `FileResourceInfo` オブジェクトです。単一のリソース専用の \\\"get\\\" API はありません。登録済みリソースを確認するための正規の方法は `listfileresources()` です。 | Python\" | Python"
type: docx
token: VWCwdHpnbofX9pxw4D1chAghnJg
sidebar_position: 2
keywords: 
  - Managed ベクトル データベース
  - Pinecone ベクトル データベース
  - 音声検索
  - セマンティック検索とは
  - zilliz
  - zilliz cloud
  - クラウド
  - list_file_resources()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_file_resources()

Returns all file resources currently registered on the Milvus クラスター. Each entry is a `FileResourceInfo` object exposing the `name` under which the resource was registered via `add_file_resource()` and the `path` (object key in the configured object store) that it points to. There is no dedicated "get" API for a single resource — `list_file_resources()` is the canonical way to inspect registered resources.

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## リクエスト構文\{#request-syntax}

```python
list_file_resources(
    timeout: float | None = None,
    **kwargs
)
```

**パラメーター：**

- **timeout** (*float* | *None*)
 この操作のタイムアウト時間（秒）です。値が `None` の場合は、タイムアウトが適用されません。

**戻り値の型：**

*list[FileResourceInfo]*

**戻り値：**

*list[FileResourceInfo]*

返されるリストの各要素は、次の属性を公開します。

- **name** (*str*)
 リソースが登録された際の名前です。

- **path** (*str*)
 登録されたファイルのオブジェクトストアキーです。`rootPath` プレフィックスを含みます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
)

resources = client.list_file_resources()
for r in resources:
    print(r.name, r.path)
# zh_terms file/zh_terms.txt
# en_stop_words file/stop_words.txt
```

