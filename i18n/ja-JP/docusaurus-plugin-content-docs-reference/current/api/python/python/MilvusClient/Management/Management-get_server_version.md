---
title: "get_server_version() | Python"
slug: /python/python/Management-get_server_version
sidebar_label: "get_server_version()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、接続されている Milvus サーバーのバージョン文字列を返します。任意で、ビルド時刻、git コミット、デプロイモードを含む詳細なサーバー情報を返します。 | Python"
type: origin
token: shared-Management-get_server_version
displayed_sidebar: pythonSidebar

---

# get_server_version()

この操作は、接続されている Milvus サーバーのバージョン文字列を返します。任意で、ビルド時刻、git コミット、デプロイモードを含む詳細なサーバー情報を返します。

## リクエスト構文\{#request-syntax}

```python
client.get_server_version(
    timeout: float = None,
    detail: bool = False
) -> Union[str, dict]
```

**パラメーター：**

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

- **detail** (*bool*)

    **True** の場合、詳細なサーバー情報を辞書として返します。デフォルト値は **False** です。

**戻り値の型：**

*str* | *dict*

**戻り値：**

`detail=False` の場合は、バージョン文字列（例：`"2.6.6"`）です。`detail=True` の場合は、`version`、`build_time`、`git_commit`、`go_version`、`deploy_mode` を含む辞書です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Get version string
version = client.get_server_version()
print(version)  # "2.6.6"

# Get detailed server info
info = client.get_server_version(detail=True)
print(info)
```
