---
title: "create_field_schema() | Python"
slug: /python/python/Collections-create_field_schema
sidebar_label: "create_field_schema()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作はフィールドスキーマを作成します。FieldSchema をラップします。 | Python"
type: origin
token: shared-Collections-create_field_schema
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_field_schema()

この操作は、フィールドスキーマを作成します。これは [FieldSchema](./FieldSchema-FieldSchema) をラップします。

## リクエスト構文\{#request-syntax}

```python
MilvusClient.create_field_schema(
    name: str,
    data_type: DataType,
    desc: str = "",
    **kwargs
) -> FieldSchema
```

<Admonition type="info" icon="📘" title="Notes">

これはクラスメソッドです。このメソッドは、`MilvusClient.create_field_schema()` のように呼び出してください。

</Admonition>

**パラメーター：**

- **name** (*str*)

    **[必須]**

    フィールドの名前です。

- **data_type** (*[DataType](./Collections-DataType)*)

    **[必須]**

    フィールドのデータ型です。

- **desc** (*str*)

    フィールドの説明です。

- **kwargs** (*dict*)

    基になる `FieldSchema` に転送される追加のキーワード引数です。たとえば、主キー用の **is_primary**、自動 ID 生成用の **auto_id**、ベクトルフィールド用の **dim**、VARCHAR フィールド用の **max_length** などがあります。

**戻り値の型：**

*[FieldSchema](./FieldSchema-FieldSchema)*

**戻り値：**

作成されたフィールドスキーマです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType

field = MilvusClient.create_field_schema(
    name="id",
    data_type=DataType.INT64,
    is_primary=True,
)
```
