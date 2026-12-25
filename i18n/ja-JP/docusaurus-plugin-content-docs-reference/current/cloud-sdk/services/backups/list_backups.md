---
title: "list_backups() | Cloud"
slug: /cloud-sdk/services/backups/list_backups
sidebar_label: "list_backups()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`/v2/backups` への `GET` リクエストでバックアップを一覧表示します。 | Cloud"
sidebar_position: 53
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_backups()

`/v2/backups` への `GET` リクエストでバックアップを一覧表示します。

## Request syntax\{#request-syntax}

```python
list_backups(
    project_id: str | None = None,
    cluster_id: str | None = None,
    creation_method: str | None = None,
    backup_type: str | None = None,
    start: str | None = None,
    end: str | None = None,
    page_size: int | None = None,
    current_page: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/backups`

**PARAMETERS:**

- **project_id** (*str | None*) -

    バックアップ一覧の対象範囲を指定するZilliz Cloudプロジェクトの識別子。
- **cluster_id** (*str | None*) -

    バックアップを返す対象のクラスの識別子。
- **creation_method** (*str | None*) -

    このメソッドで作成されたバックアップのみを返します。
- **backup_type** (*str | None*) -

    タイプでバックアップをフィルタリングします：`CLUSTER` または `COLLECTION`。
- **start** (*str | None*) -

    バックアップ時間範囲の下限（ISO 8601 UTC形式）。
- **end** (*str | None*) -

    バックアップ時間範囲の上限（ISO 8601 UTC形式）。
- **page_size** (*int | None*) -

    各ページに含まれるバックアップ項目の数。
- **current_page** (*int | None*) -

    取得するページ番号（1始まりのインデックス）。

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

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`backups`, count=`count`

**ITERATION:** `iter_backups(...)` walks every page of this operation — see [`iter_backups()`](./iter_backups.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.backups.list_backups(page_size=10)
```
