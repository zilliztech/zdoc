---
title: "connect() | Cloud"
slug: /cloud-sdk/services/milvus/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "オンラインクラスター、in07 クエリクラスター、またはプロジェクト Kite 用のネイティブ pymilvus.MilvusClient を構築します。 | Cloud"
sidebar_position: 306
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

オンラインクラスター、in07 クエリクラスター、またはプロジェクト Kite 用のネイティブ pymilvus.MilvusClient を構築します。

``token`` が省略された場合、各 RPC ごとの gRPC ``ClientInterceptor`` がインストールされ、送信 RPC ごとにアクティブな API キーを更新します。これにより、サンドボックス認証情報の 30 分での期限切れを防ぎます。

## Request syntax\{#request-syntax}

```python
connect(
    cluster_id: str | None = None,
    db_name: str = '',
    timeout: float | None = None,
    token: str | None = None,
    on_demand: bool | None = None,
    **kwargs,
) -> MilvusClient
```

**PARAMETERS:**

- **cluster_id** (*str | None*) -

    接続先クラスタの識別子。
- **db_name** (*str*) -

    接続で使用されるデータベースの名前。
- **token** (*str | None*) -

    省略可能な Milvus 認証トークン、または `user:password` 形式の認証情報。省略した場合、SDK はアクティブな API キーを注入し、送信するすべての RPC で更新します。
- **on_demand** (*bool | None*) -

    オンデマンド Kite クエリクラスタを選択します。SDK は `in07-` プレフィックスを持つクラスタ ID に対してこれを自動的に推論します。
- **kwargs** -

    基盤となるクライアントまたは操作にそのまま渡される追加のキーワード引数。

**TRANSPORT PARAMETERS:**

トランスポート用のキーワード引数は上記のパラメータ一覧から省略されています。メソッドシグネチャに、そのメソッドが受け付ける引数が示されています。

- **extra_query** (*Mapping[str, Any] | None*) -

    リクエストクエリにマージされる追加のクエリ文字列パラメータ。リージョンプレーン操作では、クライアントの `project_id` または `region_id` と競合する値は `ContextMismatchError` を発生させます。
- **extra_body** (*Mapping[str, Any] | None*) -

    ボディを送信する操作で、リクエストボディにマージされる追加の JSON ボディフィールド。
- **extra_headers** (*Mapping[str, str] | None*) -

    リクエストヘッダーにマージされる追加の HTTP ヘッダー。
- **return_raw** (*bool*) -

    アンラップされた `data` ペイロードではなく、完全なレスポンスエンベロープ（`code` と `data`）を返します。`iter_*` ヘルパーでは受け付けられません。
- **timeout** (*float | tuple[float, float] | None*) -

    リクエストのタイムアウト（秒単位）（`(connect, read)` タプルまたは単一の値）。connect ヘルパーでは、基盤となるクライアントに渡されます。`None` の場合はクライアントのデフォルト（HTTP では `(10.0, 60.0)`、SSE リクエストでは `(10.0, 310.0)`）が使用されます。`poll_interval` も受け付けるポーリングヘルパーでは、`timeout` が待機全体を制限し、`request_timeout` が各 HTTP リクエストを制限します。
- **max_pages** (*int*) -

    `iter_*` ヘルパーがたどるページの最大数。
- **poll_interval** (*float*) -

    終了状態を待機するヘルパーで、ステータスポーリング間の遅延（秒）。
- **stream** (*bool*) -

    ストリーミングメソッドでストリーミングレスポンスを要求します。

HTTP `GET` リクエストは、タイムアウト、接続エラー、および HTTP `500`/`502`/`503`/`504` の場合に、指数バックオフ（`0.5s`、`1.0s`）で最大 3 回試行されるまで再試行されます。その他のメソッドは自動的には再試行されません。

**RETURN TYPE:**

*MilvusClient*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [milvus] extra: pip install "zilliz-sdk[milvus]"
    mc = client.milvus.connect(
        "in01-xxxxxxxxxxxxxxxxxxxx",
        db_name="default",
    )
    print(mc.list_collections())
```
