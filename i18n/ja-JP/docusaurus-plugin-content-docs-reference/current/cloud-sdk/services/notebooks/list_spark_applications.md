---
title: "list_spark_applications() | Cloud"
slug: /cloud-sdk/services/notebooks/list_spark_applications
sidebar_label: "list_spark_applications()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクトおよびリージョン内で呼び出し元に表示される Spark アプリケーションを一覧表示します（GET /v2/spark/applications）。 | Cloud"
sidebar_position: 244
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_spark_applications()

プロジェクトおよびリージョン内で呼び出し元に表示される Spark アプリケーションを一覧表示します（GET /v2/spark/applications）。

## Request syntax\{#request-syntax}

```python
list_spark_applications(
    project_id: str | None = None,
    region_id: str | None = None,
    states: str | None = None,
    owner_type: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    submitted_by_me: bool | None = None,
    requested_after: str | None = None,
    requested_before: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例: `aws-us-west-2`）。
- **states** (*str | None*) -

    含めるライフサイクル状態。カンマ区切りのリストで指定します（例: `RUNNING,SUCCEEDED`）。
- **owner_type** (*str | None*) -

    結果を特定のオーナータイプ（`NOTEBOOK` または `PRINCIPAL`）に制限します。
- **notebook_id** (*str | None*) -

    Notebook に割り当てられた識別子。
- **search** (*str | None*) -

    大文字と小文字を区別しないキーワード一致で結果をフィルタリングします。
- **submitted_by_me** (*bool | None*) -

    設定すると、結果を現在のユーザーによって送信されたリソースに制限します。
- **requested_after** (*str | None*) -

    リクエストのタイムスタンプの下限。ISO 8601 UTC で表されます。
- **requested_before** (*str | None*) -

    リクエストのタイムスタンプの上限値。ISO 8601 UTC 形式で指定します。
- **after_id** (*int | None*) -

    前のページの `nextAfterId` から取得したカーソル値。`page` と組み合わせないでください。
- **limit** (*int | None*) -

    1 回のレスポンスで返される項目数の上限を指定します。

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

**ITERATION:** `iter_spark_applications(...)` walks every page of this operation — see [`iter_spark_applications()`](./iter_spark_applications.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_spark_applications(limit=10)
```
