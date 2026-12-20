---
title: "close() | Python"
slug: /python/python/Client-close
sidebar_label: "close()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、現在の Milvus クライアントを閉じます。 | Python"
type: docx
token: CWZGd48FJoFHXYx40NMcTd2FnKc
sidebar_position: 1
keywords: 
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - ベクトルデータベース チュートリアル
  - zilliz
  - zilliz cloud
  - クラウド
  - close()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# close()

この操作は、現在の Milvus クライアントを閉じます。

## リクエスト構文\{#request-syntax}

```python
close() -> None
```

**パラメーター：**

なし

**戻り値の型：**

*NoneType*

**戻り値：**

なし

**例外：**

なし

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Close the client
client.close()
```

