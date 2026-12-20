---
title: "get_flush_all_state() | Python"
slug: /python/python/Management-get_flush_all_state
sidebar_label: "get_flush_all_state()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、flush-all 操作が完了したかどうかを返します。flush 状態を確認するには、`flushall()` を呼び出した後にこれを使用してください。 | Python"
type: docx
token: Y1ZHdwi2wotA3wxwZGsc0Nsnnvc
sidebar_position: 20
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - get_flush_all_state()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_flush_all_state()

この操作は、flush-all 操作が完了したかどうかを返します。flush 状態を確認するには、`flush_all()` を呼び出した後にこの操作を使用してください。

## リクエスト構文\{#request-syntax}

```python
client.get_flush_all_state(
    flush_all_ts: int,
    timeout: float = None
) -> bool
```

**パラメーター:**

- **flush_all_ts** (*int*)

    **[必須]**

    flush-all 操作によって返され、対象の flush-all ラウンドを識別するタイムスタンプです。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。これを **None** に設定すると、任意の応答を受信した場合または任意のエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型:**

*bool*

**戻り値:**

flush-all 操作が完了している場合は **True**、それ以外の場合は **False** です。

**例外:**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生した場合に、この例外が発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.flush_all()

# Check if flush completed
is_done = client.get_flush_all_state(flush_all_ts=1)
print(is_done)  # True or False
```
