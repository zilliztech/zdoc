---
title: "FieldOpType | Python"
slug: /python/python/FieldOp-FieldOpType
sidebar_label: "FieldOpType"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"フィールドレベルの部分更新操作タイプの列挙型エイリアスです。 | Python"
type: docx
token: I8zBdZOdaorBS1xAxl4cC4E5njf
sidebar_position: 4
keywords: 
  - Elastic ベクトルデータベース
  - Pinecone と Milvus の比較
  - Chroma と Milvus の比較
  - Annoy ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - FieldOpType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FieldOpType

フィールドレベルの部分更新操作タイプの列挙型エイリアスです。

```python
class FieldPartialUpdateOp.OpType:
    REPLACE = 0
    ARRAY_APPEND = 1
    ARRAY_REMOVE = 2
    PATH_REPLACE = 3
```

**定数：**

- **REPLACE**（0）

    現在のフィールド値を置き換えます。

- **ARRAY_APPEND**（1）

    現在の配列に渡された要素を追加します。

- **ARRAY_REMOVE**（2）

    現在の配列から、渡された要素のうち一致するものをすべて削除します。

- **PATH_REPLACE**（3）

    親フィールドからの相対パスによって選択された値を置き換えます。構造体の場合は、`[index]` を使用して要素全体を 1つ置き換えるか、`[index][child]` を使用して子を 1つ置き換えます。

## 例\{#example}

操作メッセージと、エクスポートされた列挙型の値を比較します。

```python
from pymilvus import FieldOp, FieldOpType

op = FieldOp.array_append()
assert op.op == FieldOpType.ARRAY_APPEND
```
