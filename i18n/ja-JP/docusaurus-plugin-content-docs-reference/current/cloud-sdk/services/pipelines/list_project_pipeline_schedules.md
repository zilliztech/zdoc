---
title: "list_project_pipeline_schedules() | Cloud"
slug: /cloud-sdk/services/pipelines/list_project_pipeline_schedules
sidebar_label: "list_project_pipeline_schedules()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクトおよびリージョンのパイプラインスケジュールを新しい順で取得します（GET /v2/pipelines/schedules）。 | Cloud"
sidebar_position: 295
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_project_pipeline_schedules()

プロジェクトおよびリージョンのパイプラインスケジュールを新しい順で取得します（GET /v2/pipelines/schedules）。

## Request syntax\{#request-syntax}

```python
list_project_pipeline_schedules(
    project_id: str | None = None,
    region_id: str | None = None,
    pipeline_id: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    status: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/schedules`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクト識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例：`aws-us-west-2`）。
- **pipeline_id** (*str | None*) -

    Pipeline の識別子。
- **notebook_id** (*str | None*) -

    Notebook の識別子。
- **search** (*str | None*) -

    スケジュールを検索する際に使用される大文字と小文字を区別しないキーワードフィルター。
- **status** (*str | None*) -

    結果を、これらのステータスのいずれかを持つスケジュールに絞り込みます：`ACTIVE`、`PAUSED`、`FROZEN`、`MISSING`、または `UNAVAILABLE`。
- **page** (*int | None*) -

    取得するページ番号。1始まりのインデックスを使用し、有効な値は1から10000です。
- **limit** (*int | None*) -

    レスポンスで返されるスケジュール項目の最大数。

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
    result = client.pipelines.list_project_pipeline_schedules(limit=10)
```
