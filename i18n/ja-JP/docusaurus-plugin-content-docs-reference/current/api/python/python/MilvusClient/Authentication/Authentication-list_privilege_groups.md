---
title: "list_privilege_groups() | Python"
slug: /python/python/Authentication-list_privilege_groups
sidebar_label: "list_privilege_groups()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作では、既存のすべての権限グループを一覧表示します。 | Python"
type: docx
token: N6kjdex5Ao0lRqxPXBhcxq4AnNh
sidebar_position: 13
keywords: 
  - HNSW アルゴリズム
  - ベクトル類似検索
  - 近似最近傍探索
  - DiskANN
  - zilliz
  - zilliz cloud
  - クラウド
  - list_privilege_groups()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_privilege_groups()

この操作では、既存のすべての権限グループを一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_privilege_groups(
    self,
    timeout: Optional[float] = None,
    **kwargs,
) -> List[Dict[str, str]]
```

**パラメーター：**

- **timeout** (*Optional[float]*)

    この操作のタイムアウト時間です。

    これを None に設定すると、何らかの応答が到着した場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*List[Dict[str, str]]*

**戻り値：**

権限グループ名のリストです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、特に指定されたエイリアスが存在しない場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

res = client.list_privilege_groups()

# ['my_privilege_group']
```

