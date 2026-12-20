---
title: "replace() | Python"
slug: /python/python/FieldOp-replace
sidebar_label: "replace()"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"アップサート中にフィールドの明示的な置換操作を作成します。 | Python"
type: docx
token: ES6KdwdwUoN700xriVUcS3EBnVc
sidebar_position: 5
keywords: 
  - 安価なベクトルデータベース
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - 音声検索
  - zilliz
  - zilliz cloud
  - クラウド
  - replace()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# replace()

アップサート中にフィールドの明示的な置換操作を作成します。

## リクエスト構文\{#request-syntax}

```python
FieldOp.replace() -> FieldPartialUpdateOp
```

**戻り値の型：**

*FieldPartialUpdateOp*

**戻り値：**

置換の動作を選択する操作メッセージです。フィールド操作が指定されていない場合も、置換がデフォルトになります。

## 例\{#example}

明示的な置換操作の値を作成します。

```python
from pymilvus import FieldOp

op = FieldOp.replace()
print(op)
```
