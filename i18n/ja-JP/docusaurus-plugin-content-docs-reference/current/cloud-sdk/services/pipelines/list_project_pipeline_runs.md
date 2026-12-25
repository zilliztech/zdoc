---
title: "list_project_pipeline_runs() | Cloud"
slug: /cloud-sdk/services/pipelines/list_project_pipeline_runs
sidebar_label: "list_project_pipeline_runs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクトおよびリージョン内のパイプライン実行を新しい順で取得します（GET /v2/pipelines/runs）。 | Cloud"
sidebar_position: 294
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_project_pipeline_runs()

プロジェクトおよびリージョン内のパイプライン実行を新しい順で取得します（GET /v2/pipelines/runs）。

## Request syntax\{#request-syntax}

```python
list_project_pipeline_runs(
    project_id: str | None = None,
    region_id: str | None = None,
    pipeline_id: str | None = None,
    notebook_id: str | None = None,
    trigger_type: str | None = None,
    states: list[str] | None = None,
    search: str | None = None,
    include_interactive: bool | None = None,
    execution_mode: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/runs`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトのオプションの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンのオプションの識別子（例：`aws-us-west-2`）。
- **pipeline_id** (*str | None*) -

    Pipeline のオプションの識別子。
- **notebook_id** (*str | None*) -

    Notebook のオプションの識別子。
- **trigger_type** (*str | None*) -

    Pipeline の実行をフィルタリングするために使用するトリガータイプ。
- **states** (*list[str] | None*) -

    返される Pipeline の実行をフィルタリングするために使用する実行状態。
- **search** (*str | None*) -

    結果をフィルタリングするために使用する大文字と小文字を区別しないキーワード。
- **include_interactive** (*bool | None*) -

    Pipeline の実行に加えて、インタラクティブな Notebook の実行を含めるかどうか。
- **execution_mode** (*str | None*) -

    実行モードのフィルター：`BATCH` は Pipeline の実行を選択し、`INTERACTIVE` は Notebook の実行を選択します。
- **after_id** (*str | None*) -

    前のページで返された不透明なカーソル（`nextAfterId`）。`page` と併用することはできません。
- **page** (*int | None*) -

    取得するページ番号。1始まりで、1から10000の範囲に制限されます。
- **limit** (*int | None*) -

    1ページあたりに返される最大項目数。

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

**ITERATION:** `iter_project_pipeline_runs(...)` walks every page of this operation — see [`iter_project_pipeline_runs()`](./iter_project_pipeline_runs.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.pipelines.list_project_pipeline_runs(limit=10)
```
