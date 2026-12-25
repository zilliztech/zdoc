---
title: "list_spark_application_history() | Cloud"
slug: /cloud-sdk/services/notebooks/list_spark_application_history
sidebar_label: "list_spark_application_history()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Spark アプリケーションの Spark ジョブ、ステージ、またはタスクをページ分割して取得します（GET /v2/spark/applications/\\{applicationId\\}/spark-history）。 | Cloud"
sidebar_position: 243
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_spark_application_history()

Spark アプリケーションの Spark ジョブ、ステージ、またはタスクをページ分割して取得します（GET /v2/spark/applications/\{applicationId\}/spark-history）。

## Request syntax\{#request-syntax}

```python
list_spark_application_history(
    application_id: str,
    kind: str,
    project_id: str | None = None,
    region_id: str | None = None,
    job_id: int | None = None,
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

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history`

**PARAMETERS:**

- **application_id** (*str*) -

    **[REQUIRED]**

    履歴を照会する Spark アプリケーションの識別子。
- **kind** (*str*) -

    **[REQUIRED]**

    取得する履歴レコードの種類（`JOB`、`STAGE`、`TASK` など）。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（`aws-us-west-2` など）。
- **job_id** (*int | None*) -

    Spark ジョブの識別子。
- **stage_id** (*int | None*) -

    Spark ステージの識別子。
- **stage_attempt** (*int | None*) -

    Spark ステージの試行番号。
- **after_id** (*int | None*) -

    前のページによって `nextAfterId` として返される不透明なカーソルです。`page` と組み合わせることはできません。
- **limit** (*int | None*) -

    1ページあたりに返される項目の最大数。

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
    result = client.notebooks.list_spark_application_history(
        application_id="app-xxxxxxxx",
        kind="JOB",
        limit=10,
    )
```
