---
title: "list_volumes() | Cloud"
slug: /cloud-sdk/services/volumes/list_volumes
sidebar_label: "list_volumes()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ボリュームを一覧表示します。オプションでプロジェクトまたはボリュームタイプでフィルタでき、ページ番号ベースのページネーションを使用します (GET /v2/volumes)。 | Cloud"
sidebar_position: 489
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_volumes()

ボリュームを一覧表示します。オプションでプロジェクトまたはボリュームタイプでフィルタでき、ページ番号ベースのページネーションを使用します (GET /v2/volumes)。

## Request syntax\{#request-syntax}

```python
list_volumes(
    project_id: str | None = None,
    page_size: int | None = None,
    current_page: int | None = None,
    type: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/volumes`

**PARAMETERS:**

- **project_id** (*str | None*) -

    ボリューム一覧のスコープを指定する Zilliz Cloud プロジェクト識別子。
- **page_size** (*int | None*) -

    結果の 1 ページあたりに含めるボリュームの数。
- **current_page** (*int | None*) -

    取得するページ番号（1 から開始）。
- **type** (*str | None*) -

    一覧をボリュームカテゴリ（`MANAGED` または `EXTERNAL`）に限定します。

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

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`volumes`, count=`count`

**ITERATION:** `iter_volumes(...)` walks every page of this operation — see [`iter_volumes()`](./iter_volumes.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.volumes.list_volumes(page_size=10)
```
