---
title: "restore_snapshot() | Cloud"
slug: /cloud-sdk/services/milvus/restore_snapshot
sidebar_label: "restore_snapshot()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "コレクションのスナップショットを復元し、必要に応じて復元ジョブの完了を待機します。 | Cloud"
sidebar_position: 309
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_snapshot()

コレクションのスナップショットを復元し、必要に応じて復元ジョブの完了を待機します。

## Request syntax\{#request-syntax}

```python
restore_snapshot(
    source_collection_name: str,
    target_collection_name: str,
    snapshot_name: str,
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    source_db_name: str | None = None,
    target_db_name: str | None = None,
    wait: bool = True,
    poll_interval: float = 2,
    timeout: float | None = 600,
    token: str | None = None,
    on_demand: bool | None = None,
    allow_custom_endpoint: bool = False,
    extra_body: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, str] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **source_collection_name** (*str*) -

    **[REQUIRED]**

    スナップショット復元のソースコレクションの名前。
- **target_collection_name** (*str*) -

    **[REQUIRED]**

    復元先のコレクションの名前。
- **snapshot_name** (*str*) -

    **[REQUIRED]**

    復元するスナップショットの名前。
- **cluster_id** (*str | None*) -

    復元に使用するクラスタ識別子。
- **endpoint** (*str | None*) -

    Milvus エンドポイントの URL。
- **db_name** (*str*) -

    リクエストに使用するデータベース名。
- **source_db_name** (*str | None*) -

    復元元データベースの名前。
- **target_db_name** (*str | None*) -

    復元先データベースの名前。
- **wait** (*bool*) -

    操作が終了状態に達するまで待ってから返すかどうか。
- **token** (*str | None*) -

    Milvus認証用のトークンまたは`user:password`資格情報。指定しない場合、SDKは現在のAPIキーを自動的に挿入します。
- **on_demand** (*bool | None*) -

    オンデマンドKiteクエリクラスターを対象とするかどうか。`in07-`クラスターIDの場合は値が推論されます。
- **allow_custom_endpoint** (*bool*) -

    標準のZilliz Cloudドメイン外で明示的に指定されたエンドポイントを許可するかどうか。
- **request_timeout** (*float | tuple[float, float] | None*) -

    この個別リクエストに適用されるHTTPタイムアウト（秒単位）。`None`の場合はクライアントのデフォルトが使用されます。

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

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.milvus.restore_snapshot(
        source_collection_name="my_collection",
        target_collection_name="restored_collection",
        snapshot_name="my_snapshot",
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        wait=True,
    )
```
