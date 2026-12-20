---
title: "alter_role() | Python"
slug: /python/python/Authentication-alter_role
sidebar_label: "alter_role()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、既存のロールの説明を変更します。 | Python"
type: docx
token: Nz26dTDqnoSqmhxRRK5cUNVunQd
sidebar_position: 21
keywords: 
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - AI チャットボット
  - zilliz
  - zilliz cloud
  - クラウド
  - alter_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# alter_role()

この操作は、既存のロールの説明を更新します。

## リクエスト構文\{#request-syntax}

```python
client.alter_role(
    role_name: str,
    description: str,
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **role_name** (*str*)

    **[必須]**

    変更するロールの名前です。

- **description** (*str*)

    **[必須]**

    ロールの新しい説明です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。**None** に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a role
client.create_role(role_name="analytics_reader")

client.alter_role(
    role_name="analytics_reader",
    description="Read-only access for the analytics team",
)
```

## 関連メソッド\{#related-methods}

- [create_role()](./Authentication-create_role)

- [describe_role()](./Authentication-describe_role)

- [drop_role()](./Authentication-drop_role)

- [list_roles()](./Authentication-list_roles)
