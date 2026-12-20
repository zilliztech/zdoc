---
title: "create_role() | Python"
slug: /python/python/Authentication-create_role
sidebar_label: "create_role()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、ロールベースアクセス制御用のロールを作成します。 | Python"
type: docx
token: HRqudGOOnokInhxczclcADBDn8g
sidebar_position: 3
keywords: 
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Milvus ベンチマーク
  - zilliz
  - zilliz cloud
  - クラウド
  - create_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_role()

この操作は、ロールベースアクセス制御用のロールを作成します。

## リクエスト構文\{#request-syntax}

```python
create_role(
    role_name: str,
    timeout: Optional[float] = None,
    description: str = ""
) -> None
```

**パラメーター：**

- **role_name** (*str*)

    **[必須]**

    作成するロールの名前です。

- **timeout** (*float*)

    この操作のタイムアウト期間です。

- **description** (*str*)

    作成するロールの説明です。デフォルトは空の文字列です。

**戻り値の型：**

*None*

**戻り値：**

この操作は値を返しません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

- **ParamError**

    パラメーター値が無効な場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.create_role(role_name="analytics_reader")
```
