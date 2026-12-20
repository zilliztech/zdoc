---
title: "flush_all() | Python"
slug: /python/python/Management-flush_all
sidebar_label: "flush_all()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、現在のデータベース内のすべてのコレクションをフラッシュします。これにより、挿入されたすべてのデータが永続ストレージに書き込まれます。 | Python"
type: docx
token: YaXGd43eqog2RExt8btcwxQOn0f
sidebar_position: 17
keywords: 
  - ナレッジベース
  - 自然言語処理
  - AI チャットボット
  - コサイン距離
  - zilliz
  - zilliz cloud
  - クラウド
  - flush_all()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# flush_all()

この操作は、現在のデータベース内のすべてのコレクションをフラッシュします。これにより、挿入されたすべてのデータが永続ストレージに書き込まれます。

## リクエスト構文\{#request-syntax}

```python
client.flush_all(
    timeout: float = None
)
```

**パラメーター：**

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。これを **None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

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

# Flush all collections
client.flush_all()
```
