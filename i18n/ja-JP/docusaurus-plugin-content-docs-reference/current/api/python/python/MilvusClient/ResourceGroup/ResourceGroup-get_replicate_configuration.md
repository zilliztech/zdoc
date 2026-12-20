---
title: "get_replicate_configuration() | Python"
slug: /python/python/ResourceGroup-get_replicate_configuration
sidebar_label: "get_replicate_configuration()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、Milvus から現在のクロスクラスターレプリケーションのトポロジーと設定を取得します。 | Python"
type: origin
token: shared-ResourceGroup-get_replicate_configuration
displayed_sidebar: pythonSidebar

---

# get_replicate_configuration()

この操作は、Milvus から現在のクロスクラスターレプリケーションのトポロジーと設定を取得します。

## リクエスト構文\{#request-syntax}

```python
get_replicate_configuration(
    self,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **timeout** (*Optional[float]*)

    この操作のタイムアウト（秒単位）です。

- **kwargs** (*dict*)

    基盤となる RPC に渡される追加のリクエストオプションです。

**戻り値の型：**

*ReplicateConfiguration*

**戻り値：**

クラスター定義とクロスクラスタートポロジーを含む、現在のレプリケーション設定です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    レプリケーションメタデータを取得できない場合、またはリクエストが失敗した場合に発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

config = client.get_replicate_configuration()
print(config)
```
