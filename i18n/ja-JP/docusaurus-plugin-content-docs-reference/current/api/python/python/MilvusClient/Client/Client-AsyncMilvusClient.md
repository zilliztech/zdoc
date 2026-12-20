---
title: "AsyncMilvusClient | Python"
slug: /python/python/Client-AsyncMilvusClient
sidebar_label: "AsyncMilvusClient"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"AsyncMilvusClient インスタンスは、特定の Zilliz Cloud クラスターに接続する非同期 Python クライアントを表します。MilvusClient と同じパラメーターセットと動作を提供し、唯一の違いは呼び出し方にあります。 | Python"
type: docx
token: MIKkdpGuuoEaGWx1m7Fcw52inKg
sidebar_position: 3
keywords: 
  - セマンティック検索
  - 異常検知
  - sentence transformers
  - レコメンダーシステム
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - AsyncMilvusClient
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# AsyncMilvusClient

**AsyncMilvusClient** インスタンスは、特定の Milvus インスタンスに接続する非同期 Python クライアントを表します。**[MilvusClient](./Client-MilvusClient)** と同じパラメーターセットと動作を提供し、唯一の違いは呼び出し方にあります。

```python
pymilvus.AsyncMilvusClient
```

## コンストラクター\{#constructor}

一般的なユースケース用のクライアントを構築します。

<Admonition type="warning" icon="🚧" title="Warning">

**非推奨のメソッド。**

- `using_database()` は非推奨であり、PyMilvus 3.1 で削除されます。代わりに `use_database()` を使用してください。
- `add_collection_function()` は Milvus 3.0 以降ではサポートされていません。代わりに `add_function_field()` を使用してください。
- `drop_collection_function()` は Milvus 3.0 以降ではサポートされていません。代わりに `drop_function_field()` を使用してください。

</Admonition>

<Admonition type="info" icon="📘" title="Notes">

- このインターフェースはまだ初期段階にあり、今後のリリースで大幅に変更される可能性があります。本番環境では使用しないことをおすすめします。

- **AsyncMilvusClient** を呼び出すには、リクエスト処理を管理するために asyncio からイベントループを取得する必要があります。詳細については、[チュートリアル：asyncio で AsyncMilvusClient を使用する](https://milvus.io/docs/use-async-milvus-client-with-asyncio.md#Tutorial-Use-AsyncMilvusClient-with-asyncio) を参照してください。

</Admonition>

```python
AsyncMilvusClient(
    uri: str,
    user: str,
    password: str,
    db_name: str,
    token: str,
    timeout=None,
    **kwargs
)
```

**パラメーター：**

- **uri** （*string*）

    Milvus インスタンスの URI です。例：

    ```python
    YOUR_CLUSTER_ENDPOINT
    ```

- **user** （*string*）

    指定した Milvus インスタンスに接続するための有効なユーザー名です。

    対象の Milvus インスタンスで認証が有効になっている場合に使用します。認証を有効にするには、[ユーザーアクセスの認証](https://milvus.io/docs/authenticate.md) を参照してください。

    **password** と併用してください。

- **password** （*string*）

    指定した Milvus インスタンスに接続するための有効なパスワードです。

    対象の Milvus インスタンスで認証が有効になっている場合に使用します。認証を有効にするには、[ユーザーアクセスの認証](https://milvus.io/docs/authenticate.md) を参照してください。

    **user** と併用してください。

- **db_name** （*string*）

    対象の Milvus インスタンスが属するデータベースの名前です。

- **token** （*string*）

    指定した Milvus インスタンスにアクセスするための有効なアクセストークンです。

    **user** と **password** を個別に設定する代わりに使用することをおすすめします。

    このフィールドを設定する際は、次の点に注意してください。

    有効なトークンは、対象クラスターへのアクセスに使用するユーザー名とパスワードのペアをコロン（:）で連結したものです。たとえば、root ユーザーのデフォルトの認証情報である `root:Milvus` に設定できます。

    対象の Milvus インスタンスで認証が有効になっている場合に使用します。認証を有効にするには、[ユーザーアクセスの認証](https://milvus.io/docs/authenticate.md) を参照してください。

- **timeout** （*float* | *None*）  

    この操作のタイムアウト時間です。

    **None** に設定すると、いずれかの応答が到着したとき、またはエラーが発生したときに、この操作がタイムアウトすることを示します。

## 例\{#example}

```python
import asyncio
from pymilvus import AsyncMilvusClient

# Get an event loop from asyncio
loop = asyncio.get_event_loop()

# Authentication not enabled, or
client = AsyncMilvusClient("YOUR_CLUSTER_ENDPOINT")

# Authentication enabled with the root user, or
client = AsyncMilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
    db_name="default"
)

# Authentication enabled with a non-root user
client = AsyncMilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="user:password", # replace this with your token
    db_name="default"
)
```

