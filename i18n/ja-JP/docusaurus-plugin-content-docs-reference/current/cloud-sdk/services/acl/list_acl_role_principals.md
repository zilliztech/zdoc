---
title: "list_acl_role_principals() | Cloud"
slug: /cloud-sdk/services/acl/list_acl_role_principals
sidebar_label: "list_acl_role_principals()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`GET /v2/roles/{roleId}/principals` を呼び出して、ACL ロールに割り当てられたプリンシパルを一覧表示します。 | Cloud"
sidebar_position: 27
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_acl_role_principals()

`GET /v2/roles/{roleId}/principals` を呼び出して、ACL ロールに割り当てられたプリンシパルを一覧表示します。

## Request syntax\{#request-syntax}

```python
list_acl_role_principals(
    role_id: str,
    current_page: int,
    page_size: int,
    project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/roles/{roleId}/principals`

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**

    プリンシパルが一覧表示されるロールの識別子。
- **current_page** (*int*) -

    **[REQUIRED]**

    取得するページ番号（1 ベースの番号付け）。
- **page_size** (*int*) -

    **[REQUIRED]**

    各ページで返すプリンシパルの数。
- **project_id** (*str | None*) -

    プリンシパル一覧のためのオプションの Zilliz Cloud プロジェクト識別子。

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

**ITERATION:** `iter_acl_role_principals(...)` walks every page of this operation — see [`iter_acl_role_principals()`](./iter_acl_role_principals.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.acl.list_acl_role_principals(
        role_id="role-xxxxxxxx",
        current_page=1,
        page_size=10,
    )
```
