---
title: "restore_cluster_backup() | Cloud"
slug: /cloud-sdk/services/backups/restore_cluster_backup
sidebar_label: "restore_cluster_backup()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`/v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster` への `POST` リクエストでクラスタバックアップを復元します。 | Cloud"
sidebar_position: 54
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_cluster_backup()

`/v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster` への `POST` リクエストでクラスタバックアップを復元します。

## Request syntax\{#request-syntax}

```python
restore_cluster_backup(
    cluster_id: str,
    backup_id: str,
    cluster_name: str,
    cu_size: int,
    project_id: str,
    description: str | None = None,
    collection_status: str | None = None,
    restore_version_policy: str | None = None,
    version: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

    復元操作の対象となるクラスの識別子。
- **backup_id** (*str*) -

    **[REQUIRED]**

    復元するバックアップの識別子。
- **cluster_name** (*str*) -

    **[REQUIRED]**

    復元操作の対象クラスターの名前。
- **cu_size** (*int*) -

    **[REQUIRED]**

    復元用のコンピューティングユニット（CU）サイズ。
- **project_id** (*str*) -

    **[REQUIRED]**

    Zilliz Cloud プロジェクトの識別子。
- **description** (*str | None*) -

    リソースに関連付けられた任意の説明。
- **collection_status** (*str | None*) -

    復元後のクラスター内のコレクションに適用するステータス。デフォルトは `RELEASE` です。
- **restore_version_policy** (*str | None*) -

    復元後のクラスターの Milvus バージョンを選択するポリシー: `LATEST` または `ORIGINAL`。
- **version** (*Mapping[str, Any] | None*) -

    復元用のバージョン選択またはメタデータ。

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
    result = client.backups.restore_cluster_backup(
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        backup_id="backup-xxxxxxxx",
        cluster_name="my-cluster",
        cu_size=8,
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
    )
```
