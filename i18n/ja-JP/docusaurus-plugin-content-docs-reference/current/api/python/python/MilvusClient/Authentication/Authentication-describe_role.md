---
title: "describe_role() | Python"
slug: /python/python/Authentication-describe_role
sidebar_label: "describe_role()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、特定のロールを記述します。 | Python"
type: docx
token: KoC3dcgn8oiJkNx8uZNcHvE4nxe
sidebar_position: 5
keywords: 
  - 密ベクトル
  - 階層型ナビゲート可能スモールワールド
  - 密な埋め込み
  - Faiss ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - describe_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_role()

この操作は、特定のロールを記述します。

## リクエスト構文\{#request-syntax}

```python
describe_role(
    role_name: str,
    timeout: Optional[float] = None
) -> Dict
```

**パラメーター：**

- **role_name** (*str*)

    **[必須]**

    記述するロールの名前です。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト期間です。 

    **None** に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*dict*

**戻り値：**

ロール名、その説明、およびロールに割り当てられた権限を含む辞書です。辞書の構造は以下の通りです。

```python
{
    'role': str,
    'description': str,
    'privileges': [
        {
            'object_type': str,
            'object_name': str,
            'db_name': str,
            'role_name': str,
            'privilege': str,
            'grantor_name': str
        }
    ]
}
```

**パラメーター：**

- **object_type** (*str*)

    ロールに付与されるリソースオブジェクトの種類です。 

    指定可能な値は、**コレクション**、**Global**、および **User** です。

- **object_name** (*str*)

    ロールに付与されるリソースオブジェクトの名前です。アスタリスク（*）を使用することをおすすめします。

- **db_name** (*str*)

    ロールがアクセスできるデータベースの名前です。

- **role_name** (*str*)

    指定されたロールの名前です。

- **privilege** (*str*)

    ロールに付与された権限の名前です。詳細については、[Users & Roles](https://milvus.io/docs/users_and_roles.md) を参照してください。

- **grantor_name** (*str*)

    指定されたロールに上記の権限を付与したユーザーの名前です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

- **BaseException**

    この操作が失敗した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a role
client.create_role(role_name="read_only")

# 3. Grant permissions
client.grant_privilege(
    role_name="read_only",
    object_type="Global",
    privilege="DescribeCollection",
    object_name="*"
)

# 3. Describe the role
client.describe_role(role_name="read_only")

# Output
#
# {
#     "role": "read_only",
#     "privileges": [
#         {
#             "object_type": "Global",
#             "object_name": "*",
#             "db_name": "default",
#             "role_name": "read_only",
#             "privilege": "DescribeCollection",
#             "grantor_name": "root"
#         }
#     ]
# }
```

