---
title: "create_struct_field_schema() | Python"
slug: /python/python/Collections-create_struct_field_schema
sidebar_label: "create_struct_field_schema()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、構造体フィールドのスキーマを作成します。 | Python"
type: origin
token: shared-Collections-create_struct_field_schema
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_struct_field_schema()

この操作は、構造体フィールドのスキーマを作成します。

## リクエスト構文\{#request-syntax}

```python
MilvusClient.create_struct_field_schema(**kwargs) -> StructFieldSchema
```

<Admonition type="info" icon="📘" title="Notes">

これはクラスメソッドです。このメソッドは、次のように呼び出してください：`MilvusClient.create_struct_field_schema()`。

</Admonition>

**パラメーター：**

- **nullable** (*bool*)

    構造体フィールドに null 値を指定できるかどうかです。値はデフォルトで **False** です。

- **description** (*str*)

    構造体フィールドの説明です。値はデフォルトで空の文字列です。

**戻り値の型：**

*[StructFieldSchema](./StructFieldSchema-StructFieldSchema)*

**戻り値：**

作成された構造体フィールドのスキーマです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

struct_schema = MilvusClient.create_struct_field_schema()
```
