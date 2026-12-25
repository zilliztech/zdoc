---
title: "list_notebook_folders() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebook_folders
sidebar_label: "list_notebook_folders()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクトおよびリージョン内の共有 Notebook フォルダーを取得し、既定ではすべてのフォルダーを返すか、parentFolderId でフィルタリングします (GET /v2/notebooks/folders)。 | Cloud"
sidebar_position: 231
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebook_folders()

プロジェクトおよびリージョン内の共有 Notebook フォルダーを取得し、既定ではすべてのフォルダーを返すか、parentFolderId でフィルタリングします (GET /v2/notebooks/folders)。

## Request syntax\{#request-syntax}

```python
list_notebook_folders(
    project_id: str | None = None,
    region_id: str | None = None,
    parent_folder_id: str | None = None,
    after_id: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/folders`

**PARAMETERS:**

- **project_id** (*str | None*) -

    フォルダを一覧表示する Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    フォルダ一覧の対象範囲を指定するクラウドリージョン識別子（例：`aws-us-west-2`）。
- **parent_folder_id** (*str | None*) -

    一覧のフィルタリングに使用する親 Notebook フォルダの識別子。
- **after_id** (*str | None*) -

    前のページの `nextAfterId` 値から取得した不透明なカーソル。`page` とは併用できません。
- **limit** (*int | None*) -

    1ページで返されるNotebookフォルダレコードの最大数。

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

**ITERATION:** `iter_notebook_folders(...)` walks every page of this operation — see [`iter_notebook_folders()`](./iter_notebook_folders.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_notebook_folders(limit=10)
```
