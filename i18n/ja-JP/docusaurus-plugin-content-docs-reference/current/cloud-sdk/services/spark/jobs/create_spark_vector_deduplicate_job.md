---
title: "create_spark_vector_deduplicate_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_spark_vector_deduplicate_job
sidebar_label: "create_spark_vector_deduplicate_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`/v2/projects/{projectId}/jobs/dedup/vector` への `POST` リクエストを介して、Sparkベクトル重複排除ジョブを作成します。 | Cloud"
sidebar_position: 458
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_spark_vector_deduplicate_job()

`/v2/projects/{projectId}/jobs/dedup/vector` への `POST` リクエストを介して、Sparkベクトル重複排除ジョブを作成します。

## Request syntax\{#request-syntax}

```python
create_spark_vector_deduplicate_job(
    project_id: str,
    idempotency_key: str | None = None,
    description: str | None = None,
    region_id: str | None = None,
    input: Mapping[str, Any] | None = None,
    output: Mapping[str, Any] | None = None,
    resource_size: str | None = None,
    timeout_seconds: int | None = None,
    primary_key_field: str | None = None,
    vector_field: str | None = None,
    keep_by: str | None = None,
    metric: str | None = None,
    similarity_threshold: float | None = None,
    output_mode: str | None = None,
    target_dedup_rate: float | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/dedup/vector`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    ジョブを作成する Zilliz Cloud プロジェクトの識別子。
- **idempotency_key** (*str | None*) -

    リクエストを冪等にするために使用するキー。
- **description** (*str | None*) -

    リソースに関連付ける任意の説明。
- **region_id** (*str | None*) -

    `aws-us-west-2` などのクラウドリージョン識別子。
- **input** (*Mapping[str, Any] | None*) -

    ジョブの入力データリソースへの参照。
- **output** (*Mapping[str, Any] | None*) -

    ジョブの出力データリソースへの参照。
- **resource_size** (*str | None*) -

    ジョブに割り当てられたリソースサイズ。
- **timeout_seconds** (*int | None*) -

    ジョブのタイムアウト値（秒単位）。
- **primary_key_field** (*str | None*) -

    重複排除ジョブで使用する主キーフィールドの名前。
- **vector_field** (*str | None*) -

    重複排除するベクトルフィールドの名前。
- **keep_by** (*str | None*) -

    重複レコードのうちどちらを保持するかを決定します。`<column>:min` または `<column>:max` の形式で指定します。
- **metric** (*str | None*) -

    適用する距離メトリクス。`L2` または `COSINE` で指定します。
- **similarity_threshold** (*float | None*) -

    ベクトル重複排除時に適用される類似度しきい値。
- **output_mode** (*str | None*) -

    ベクトル重複排除の出力モード。`map` または `deduped_rows` のいずれか。
- **target_dedup_rate** (*float | None*) -

    ベクトル重複排除ジョブの目標重複排除率。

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
    result = client.spark.jobs.create_spark_vector_deduplicate_job(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/dedup-vector/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
        primary_key_field="id",
        vector_field="vector",
        keep_by="createdAt:max",
        metric="COSINE",
        similarity_threshold=0.9,
    )
```
