---
title: "create_pipeline_schedule() | Cloud"
slug: /cloud-sdk/services/pipelines/create_pipeline_schedule
sidebar_label: "create_pipeline_schedule()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Pipeline の Cron スケジュールを作成します (POST /v2/pipelines/\\{pipelineId\\}/schedules)。 | Cloud"
sidebar_position: 274
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_pipeline_schedule()

Pipeline の Cron スケジュールを作成します (POST /v2/pipelines/\{pipelineId\}/schedules)。

## Request syntax\{#request-syntax}

```python
create_pipeline_schedule(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    quartz_cron_expression: str | None = None,
    timezone_id: str | None = None,
    paused: bool | None = None,
    params: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/pipelines/{pipelineId}/schedules`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**

    スケジュールが対象とするPipelineの識別子。
- **project_id** (*str | None*) -

    対象の Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    `aws-us-west-2` などのクラウドリージョンの識別子。
- **name** (*str | None*) -

    Pipeline スケジュールに割り当てる名前。
- **quartz_cron_expression** (*str | None*) -

    Pipeline スケジュールの実行タイミングを定義する Quartz cron 式。
- **timezone_id** (*str | None*) -

    Pipeline スケジュールで使用される IANA タイムゾーン識別子。
- **paused** (*bool | None*) -

    Pipeline スケジュールが一時停止されているかどうかを制御します。
- **params** (*Mapping[str, Any] | None*) -

    各スケジュール実行に渡されるランタイムパラメータ（文字列のキーと値）。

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
    result = client.pipelines.create_pipeline_schedule(
        pipeline_id="pl-xxxxxxxx",
        name="daily-run",
        quartz_cron_expression="0 8 * * * ?",
        timezone_id="UTC",
        paused=False,
    )
```
