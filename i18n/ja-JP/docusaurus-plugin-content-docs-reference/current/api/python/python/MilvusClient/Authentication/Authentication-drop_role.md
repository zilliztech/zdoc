---
title: "drop_role() | Python"
slug: /python/python/Authentication-drop_role
sidebar_label: "drop_role()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この操作はカスタムロールを削除します。 | Python"
type: docx
token: KUAXdm3o3opQPex8N69cMlPbnTh
sidebar_position: 8
keywords: 
  - LLM ハルシネーション
  - ハイブリッド検索
  - 字句検索
  - 最近傍検索
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_role()

この操作はカスタムロールを削除します。

## リクエスト構文\{#request-syntax}

```python
drop_role(
    role_name: str,
    force_drop: bool = False,
    timeout: Optional[float] = None,
    **kwargs,
) -> None
```

**パラメーター：**

- **role_name** (*str*)

    **[必須]**

    削除するロールの名前です。

- **force_drop** (*bool*)

    権限またはユーザーが割り当てられている場合でも、ロールを強制的に削除するかどうかを指定します。デフォルトは **False** です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。**None** に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

- **BaseException**

    この操作が失敗した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a role
client.create_role(role_name="read_only")

# Drop a role
client.drop_role(role_name="read_only")

# Force drop a role with assigned privileges
client.create_role(role_name="custom_role")
client.drop_role(role_name="custom_role", force_drop=True)
```
