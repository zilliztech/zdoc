---
title: "restore_collection_backup() | Cloud"
slug: /cloud-sdk/services/backups/restore_collection_backup
sidebar_label: "restore_collection_backup()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "バックアップからコレクションを復元します (POST /v2/clusters/\\{CLUSTER_ID\\}/backups/\\{BACKUP_ID\\}/restoreCollection)。 | Cloud"
sidebar_position: 55
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_collection_backup()

バックアップからコレクションを復元します (POST /v2/clusters/\{CLUSTER_ID\}/backups/\{BACKUP_ID\}/restoreCollection)。

## Request syntax\{#request-syntax}

```python
restore_collection_backup(
    cluster_id: str,
    backup_id: str,
    dest_cluster_id: str,
    db_collections: list[Mapping[str, Any]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCollection`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

    クラスターの ID。
- **backup_id** (*str*) -

    **[REQUIRED]**

    復元するバックアップの ID。
- **dest_cluster_id** (*str*) -

    **[REQUIRED]**

    コレクションの復元先となる宛先クラスターの ID。
- **db_collections** (*list[Mapping[str, Any]] | None*) -

    バックアップまたは復元に含めるデータベースとコレクション。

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

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.backups.restore_collection_backup(
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        backup_id="backup-xxxxxxxx",
        dest_cluster_id="in01-yyyyyyyyyyyyyyyyyyyy",
        db_collections=[{"dbName": "default", "collectionNames": ["my_collection"]}],
    )
```
