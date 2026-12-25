---
title: "create_pipeline() | Cloud"
slug: /cloud-sdk/services/pipelines/create_pipeline
sidebar_label: "create_pipeline()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "保存済みの Notebook HISTORY バージョンからオフライン Pipeline を公開します (POST /v2/pipelines)。 | Cloud"
sidebar_position: 273
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_pipeline()

保存済みの Notebook HISTORY バージョンからオフライン Pipeline を公開します (POST /v2/pipelines)。

## Request syntax\{#request-syntax}

```python
create_pipeline(
    project_id: str | None = None,
    region_id: str | None = None,
    notebook_id: str | None = None,
    notebook_version_id: str | None = None,
    name: str | None = None,
    description: str | None = None,
    run_as_principal_id: str | None = None,
    general_spec_id: str | None = None,
    default_params: Mapping[str, Any] | None = None,
    max_concurrent_runs: int | None = None,
    queue_enabled: bool | None = None,
    max_queue_size: int | None = None,
    run_timeout_minutes: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/pipelines`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Pipeline が作成される Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例: `aws-us-west-2`）。
- **notebook_id** (*str | None*) -

    Pipeline に関連付けられた Notebook の識別子。
- **notebook_version_id** (*str | None*) -

    Pipeline で使用される変更不可の HISTORY Notebook バージョンの識別子。
- **name** (*str | None*) -

    新しいPipelineに割り当てる名前。
- **description** (*str | None*) -

    Pipelineに添付する任意の説明。
- **run_as_principal_id** (*str | None*) -

    Pipelineの実行に使用するプリンシパルID。
- **general_spec_id** (*str | None*) -

    Pipelineが使用する汎用コンピュート仕様の識別子。
- **default_params** (*Mapping[str, Any] | None*) -

    Pipelineの実行にデフォルトで適用されるランタイムパラメータ値。
- **max_concurrent_runs** (*int | None*) -

    同時に実行できるPipeline実行の最大数。
- **queue_enabled** (*bool | None*) -

    同時実行数の上限に達したときにPipeline実行をキューに入れるかどうかを決定します。
- **max_queue_size** (*int | None*) -

    キューで待機できるPipeline実行の最大数。
- **run_timeout_minutes** (*int | None*) -

    Pipeline実行の最大実行時間（分単位、1～1440）。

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
    result = client.pipelines.create_pipeline(
        notebook_id="nb-xxxxxxxx",
        notebook_version_id="nbv-xxxxxxxx",
        name="my-pipeline",
        run_timeout_minutes=60,
    )
```
