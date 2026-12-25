---
title: "restore_external_snapshot() | Cloud"
slug: /cloud-sdk/services/milvus/restore_external_snapshot
sidebar_label: "restore_external_snapshot()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ray-milvus からのスナップショットなど外部スナップショットを新しいコレクションに復元し、必要に応じて操作が終了状態に達するまで待機します。 | Cloud"
sidebar_position: 308
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_external_snapshot()

ray-milvus からのスナップショットなど外部スナップショットを新しいコレクションに復元し、必要に応じて操作が終了状態に達するまで待機します。

## Request syntax\{#request-syntax}

```python
restore_external_snapshot(
    target_collection_name: str,
    snapshot_metadata_uri: str,
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    external_spec: str | Mapping[str, Any] | None = None,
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

- **target_collection_name** (*str*) -

    **[REQUIRED]**

    復元されたスナップショットの格納先となるターゲットコレクションの名前。
- **snapshot_metadata_uri** (*str*) -

    **[REQUIRED]**

    外部スナップショットのメタデータを指す URI。
- **cluster_id** (*str | None*) -

    クラスターの識別子。
- **endpoint** (*str | None*) -

    Milvus エンドポイントの URL。
- **db_name** (*str*) -

    データベース名。
- **external_spec** (*str | Mapping[str, Any] | None*) -

    外部ソースの仕様。
- **wait** (*bool*) -

    復元が終了状態に達するまで待機するかどうか。デフォルトは true です。
- **token** (*str | None*) -

    Milvus の認証トークンまたは `user:password` 形式の認証情報。指定しない場合、SDK が現在の API キーを提供します。
- **on_demand** (*bool | None*) -

    ターゲットとして On-Demand Kite クエリクラスタを選択します。`in07-` で始まるクラスタ ID の場合は自動的に推定されます。
- **allow_custom_endpoint** (*bool*) -

    標準の Zilliz Cloud ドメイン外にある明示的なエンドポイントの使用を許可します。
- **request_timeout** (*float | tuple[float, float] | None*) -

    各リクエストの HTTP タイムアウト（秒単位）。`None` の場合はクライアントのデフォルトが適用されます。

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
    result = client.milvus.restore_external_snapshot(
        target_collection_name="restored_collection",
        snapshot_metadata_uri="s3://my-bucket/snapshots/metadata.json",
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        wait=True,
    )
```
