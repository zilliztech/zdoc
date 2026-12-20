---
title: "MilvusClient | Python"
slug: /python/python/Client-MilvusClient
sidebar_label: "MilvusClient"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"MilvusClient インスタンスは、特定の Zilliz Cloud クラスターに接続する Python クライアントを表します。 | Python"
type: docx
token: SojTdgw1joOuA8xMzb5cMUFYnce
sidebar_position: 2
keywords: 
  - 字句検索
  - 最近傍探索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - zilliz
  - zilliz cloud
  - クラウド
  - MilvusClient
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClient

**MilvusClient** インスタンスは、特定の Milvus インスタンスに接続する Python クライアントを表します。

```python
pymilvus.MilvusClient
```

## コンストラクター\{#constructor}

一般的なユースケース向けのクライアントを構築します。

<Admonition type="info" icon="📘" title="Notes">

このクライアントは、Milvus で作成、読み取り、更新、削除（CRUD）操作を処理する現在の API セットに代わる、使いやすい代替手段として機能します。

</Admonition>

```python
MilvusClient(
    uri: str,
    user: str,
    password: str,
    db_name: str,
    token: str,
    timeout=None,
    **kwargs
)
```

**パラメーター:**

- **uri** (*string*)

    Milvus インスタンスの URI です。例：

    ```python
    YOUR_CLUSTER_ENDPOINT
    ```

- **user** (*string*)

    指定した Milvus インスタンスへの接続に使用する有効なユーザー名です。

    対象の Milvus インスタンスで認証が有効になっている場合は、これを使用します。認証を有効にする方法については、[ユーザーアクセスの認証](https://milvus.io/docs/authenticate.md) を参照してください。

    **password** と組み合わせて使用します。

- **password** (*string*)

    指定した Milvus インスタンスへの接続に使用する有効なパスワードです。

    対象の Milvus インスタンスで認証が有効になっている場合は、これを使用します。認証を有効にする方法については、[ユーザーアクセスの認証](https://milvus.io/docs/authenticate.md) を参照してください。

    **user** と組み合わせて使用します。

- **db_name** (*string*)

    対象の Milvus インスタンスが属するデータベースの名前です。

- **token** (*string*)

    指定した Milvus インスタンスにアクセスするための有効なアクセストークンです。

    **user** と **password** を個別に設定する代わりに、推奨される方法として使用できます。

    このフィールドを設定する際は、次の点に注意してください。

    有効なトークンは、対象のクラスターへのアクセスに使用するユーザー名とパスワードのペアをコロン（:）で連結したものである必要があります。たとえば、`root:Milvus` に設定できます。これは root ユーザーのデフォルトの認証情報です。

    対象の Milvus インスタンスで認証が有効になっている場合は、これを使用します。認証を有効にする方法については、[ユーザーアクセスの認証](https://milvus.io/docs/authenticate.md) を参照してください。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト期間です。

    これを **None** に設定すると、応答が返るかエラーが発生したときに、この操作がタイムアウトすることを示します。

## 例\{#example}

```python
from pymilvus import MilvusClient

# Authentication not enabled
client = MilvusClient("YOUR_CLUSTER_ENDPOINT")

# Authentication enabled with the root user
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
    db_name="default"
)

# Authentication enabled with a non-root user
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="user:password", # replace this with your token
    db_name="default"
)
```

