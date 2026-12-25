---
title: "create_exact_search_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_exact_search_job
sidebar_label: "create_exact_search_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`POST /v2/projects/{projectId}/jobs/exactSearch` で完全検索ジョブを作成します。 | Cloud"
sidebar_position: 450
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_exact_search_job()

`POST /v2/projects/{projectId}/jobs/exactSearch` で完全検索ジョブを作成します。

## Request syntax\{#request-syntax}

```python
create_exact_search_job(
    project_id: str,
    region_id: str,
    input: Mapping[str, Any],
    output: Mapping[str, Any],
    query: Mapping[str, Any],
    idempotency_key: str | None = None,
    description: str | None = None,
    resource_size: str | None = None,
    timeout_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/exactSearch`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str*) -

    **[REQUIRED]**

    `aws-us-west-2` などのクラウドリージョン識別子。
- **input** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    ジョブの入力データリソースへの参照。
- **output** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    ジョブの出力データリソースへの参照。
- **query** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    Volume クエリデータセットとその完全検索パラメータ。
- **idempotency_key** (*str | None*) -

    リクエストに関連付けられた冪等性キー。
- **description** (*str | None*) -

    リソースを説明する任意のテキスト。
- **resource_size** (*str | None*) -

    ジョブに設定されたリソースサイズ。
- **timeout_seconds** (*int | None*) -

    ジョブのタイムアウト（秒単位）。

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
    result = client.spark.jobs.create_exact_search_job(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/v1/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
        query={"volumeName": "incoming", "paths": ["queries/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector", "metric": "COSINE", "topK": 10},
    )
```
