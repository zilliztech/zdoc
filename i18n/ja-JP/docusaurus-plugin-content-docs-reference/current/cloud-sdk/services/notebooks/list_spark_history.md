---
title: "list_spark_history() | Cloud"
slug: /cloud-sdk/services/notebooks/list_spark_history
sidebar_label: "list_spark_history()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "元の Notebook の現在の結果表示権限によって承認された Spark セル履歴を取得します（GET /v2/notebooks/\\{notebookId\\}/executions/\\{executionId\\}/spark-history）。 | Cloud"
sidebar_position: 245
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_spark_history()

元の Notebook の現在の結果表示権限によって承認された Spark セル履歴を取得します（GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history）。

## Request syntax\{#request-syntax}

```python
list_spark_history(
    notebook_id: str,
    execution_id: str,
    kind: str,
    cell_execution_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    stage_id: int | None = None,
    stage_attempt: int | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Spark 履歴を取得する Notebook の識別子。
- **execution_id** (*str*) -

    **[REQUIRED]**

    Notebook または Pipeline の実行の識別子。
- **kind** (*str*) -

    **[REQUIRED]**

    取得する履歴レコードの種類（例：`JOB`、`STAGE`、`TASK`）。
- **cell_execution_id** (*str*) -

    **[REQUIRED]**

    セル実行の識別子。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例：`aws-us-west-2`）。
- **stage_id** (*int | None*) -

    Spark ステージの識別子。
- **stage_attempt** (*int | None*) -

    Spark ステージの試行番号。
- **after_id** (*int | None*) -

    前のページから `nextAfterId` として返されたカーソル。`page` と併用しないでください。
- **limit** (*int | None*) -

    返される項目数の上限を設定します。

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

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, cursor=`nextAfterId`

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_spark_history(
        notebook_id="nb-xxxxxxxx",
        execution_id="nbe-xxxxxxxx",
        kind="JOB",
        cell_execution_id="ce-xxxxxxxx",
        limit=10,
    )
```
