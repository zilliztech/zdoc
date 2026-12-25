---
title: "list_notebooks() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebooks
sidebar_label: "list_notebooks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクトおよびリージョン内の Notebook を一覧表示します (GET /v2/notebooks)。 | Cloud"
sidebar_position: 236
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebooks()

プロジェクトおよびリージョン内の Notebook を一覧表示します (GET /v2/notebooks)。

## Request syntax\{#request-syntax}

```python
list_notebooks(
    project_id: str | None = None,
    region_id: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    folder_id: str | None = None,
    include_subfolders: bool | None = None,
    search: str | None = None,
    created_by: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks`

**PARAMETERS:**

- **project_id** (*str | None*) -

    リクエストのスコープを定める Zilliz Cloud プロジェクト識別子。
- **region_id** (*str | None*) -

    クラウドリージョン識別子（例: `aws-us-west-2`）。
- **after_id** (*str | None*) -

    前のページから提供されるカーソル（`nextAfterId`）。`page` と組み合わせることはできません。
- **page** (*int | None*) -

    取得するページ番号（1始まり、1から10000の範囲）。
- **limit** (*int | None*) -

    1ページあたりに返されるアイテムの最大数。
- **folder_id** (*str | None*) -

    NotebookフォルダーのID。対応している場合は、プロジェクトのルートを選択するために空文字列を渡します。
- **include_subfolders** (*bool | None*) -

    サブフォルダーにあるNotebookを含めるかどうか。
- **search** (*str | None*) -

    大文字と小文字を区別せずに適用されるキーワードフィルター。
- **created_by** (*str | None*) -

    結果を、このプリンシパルIDによって作成されたNotebookに限定します。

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

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_notebooks(...)` walks every page of this operation — see [`iter_notebooks()`](./iter_notebooks.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_notebooks(limit=10)
```
