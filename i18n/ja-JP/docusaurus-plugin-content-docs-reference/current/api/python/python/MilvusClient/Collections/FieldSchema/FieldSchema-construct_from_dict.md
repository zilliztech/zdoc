---
title: "construct_from_dict() | Python"
slug: /python/python/FieldSchema-construct_from_dict
sidebar_label: "construct_from_dict()"
beta: false
added_since: Inherit
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、辞書表現から FieldSchema オブジェクトを構築します。 | Python"
type: docx
token: ASRmddh2eo3Q4axtV3RcLfvmnYU
sidebar_position: 2
keywords: 
  - 画像類似検索
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - construct_from_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# construct_from_dict()

この操作では、辞書表現から [FieldSchema](./FieldSchema-FieldSchema) オブジェクトを構築します。

## リクエスト構文\{#request-syntax}

```python
construct_from_dict(
    raw: dict
)
```

<Admonition type="info" icon="📘" title="Notes">

これはクラスメソッドです。クラスのインスタンスではなく、次のようにクラスから呼び出してください。

`FieldSchema.construct_from_dict()`

</Admonition>

**パラメーター：**

- **raw** (*dict*)

    フィールドスキーマを構築するための生データを含む辞書です。

**戻り値の型：**

*[FieldSchema](./FieldSchema-FieldSchema)*

**戻り値：**

[FieldSchema](./FieldSchema-FieldSchema) オブジェクトです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import FieldSchema, DataType  

# Create a dictionary to pass to construct_from_dict 
field_dict = {   
    "name": "primary_key",    
    "type": DataType.INT64,   
    "description": "test_field_schema"
}  

# Construct a FieldSchema object from the dictionary
field = FieldSchema.construct_from_dict(field_dict)  

print(field)

# Output
# {'name': 'primary_key', 'description': 'test_field_schema', 'type': <DataType.INT64: 5>}
```

