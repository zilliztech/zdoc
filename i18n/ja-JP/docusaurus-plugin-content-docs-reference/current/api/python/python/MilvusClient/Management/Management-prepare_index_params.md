---
title: "prepare_index_params() | Python"
slug: /python/python/Management-prepare_index_params
sidebar_label: "prepare_index_params()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、特定のコレクションのインデックスを構築するためのインデックスパラメーターを準備します。 | Python"
type: docx
token: CAzpdAw3wo4ZqrxhjTLcEGBBn1S
sidebar_position: 11
keywords: 
  - Milvus データベース
  - Milvus Lite
  - Milvus ベンチマーク
  - マネージド Milvus
  - zilliz
  - zilliz cloud
  - クラウド
  - prepare_index_params()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# prepare_index_params()

この操作は、特定のコレクションのインデックスを構築するためのインデックスパラメーターを準備します。

## リクエスト構文\{#request-syntax}

```python
pymilvus.MilvusClient.prepare_index_params(field_name: str = "") -> IndexParams
```

**パラメーター：**

- **field_name**（*str*）
デフォルト：`""`
インデックスを構築するフィールドの名前です。省略した場合、返された `IndexParams.add_index()` を使用して、後からフィールド名を追加します。

**戻り値の型：**

*IndexParams*

**戻り値：**

**IndexParams** には、**IndexParam** オブジェクトのリストが含まれます。

- **IndexParams**

    **IndexParam** オブジェクトのリストです。

```text
    ├── IndexParams 
    │       └── add_index()
```

    このオブジェクトには、リストにインデックスを追加するための **[add_index()](./Management-add_index)** メソッドがあります。

**例外：**

None

## 例\{#example}

```python
from pymilvus import MilvusClient

index_params = MilvusClient.prepare_index_params()
```

- [add_index()](./Management-add_index)

- [create_index()](./Management-create_index)

- [describe_index()](./Management-describe_index)

- [drop_index()](./Management-drop_index)

- [list_indexes()](./Management-list_indexes)
