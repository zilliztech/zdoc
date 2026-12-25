---
title: "list_role_principals() | Cloud"
slug: /cloud-sdk/services/acl/list_role_principals
sidebar_label: "list_role_principals()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ロールにバインドされたプリンシパルを返します（GET /v2/roles/\\{roleId\\}/principals）。 | Cloud"
sidebar_position: 31
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_role_principals()

ロールにバインドされたプリンシパルを返します（GET /v2/roles/\{roleId\}/principals）。

## Request syntax\{#request-syntax}

```python
list_role_principals(
    role_id: str,
    project_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**

    ロールの識別子。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **current_page** (*int | None*) -

    取得する 1 始まりのページ番号を指定します。
- **page_size** (*int | None*) -

    1 ページあたりに返される項目数を指定します。
- **kwargs** -

    基盤となるクライアントまたは操作にそのまま渡される追加のキーワード引数を受け付けます。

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

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`principals`, count=`count`

**ITERATION:** `iter_role_principals(...)` walks every page of this operation — see [`iter_role_principals()`](./iter_role_principals.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.acl.list_role_principals(
        role_id="role-xxxxxxxx",
        page_size=10,
    )
```
