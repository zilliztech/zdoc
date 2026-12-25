---
title: "get_pipeline_run_cell_artifact() | Cloud"
slug: /cloud-sdk/services/pipelines/get_pipeline_run_cell_artifact
sidebar_label: "get_pipeline_run_cell_artifact()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Pipeline 実行セルによって生成されたバイナリアーティファクトをストリームします (GET /v2/pipelines/\\{pipelineId\\}/runs/\\{runId\\}/cells/\\{cellId\\}/artifacts/\\{artifactId\\})。 | Cloud"
sidebar_position: 281
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_pipeline_run_cell_artifact()

Pipeline 実行セルによって生成されたバイナリアーティファクトをストリームします (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/cells/\{cellId\}/artifacts/\{artifactId\})。

## Request syntax\{#request-syntax}

```python
get_pipeline_run_cell_artifact(
    pipeline_id: str,
    run_id: str,
    cell_id: str,
    artifact_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    byte_start: int | None = None,
    byte_end: int | None = None,
    if_none_match: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/cells/{cellId}/artifacts/{artifactId}`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**

    実行セルにアーティファクトが含まれる Pipeline の識別子。
- **run_id** (*str*) -

    **[REQUIRED]**

    対象のセルを含む Pipeline 実行の識別子。
- **cell_id** (*str*) -

    **[REQUIRED]**

    Notebook セルを識別する UUID 文字列。
- **artifact_id** (*str*) -

    **[REQUIRED]**

    ストリーミングするセルアーティファクトの識別子。
- **project_id** (*str | None*) -

    このリクエストに対する Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    `aws-us-west-2` などのクラウドリージョン識別子。
- **byte_start** (*int | None*) -

    アーティファクトの一部をダウンロードするための開始バイトオフセット。
- **byte_end** (*int | None*) -

    アーティファクトの一部をダウンロードするための終了バイトオフセット（その位置は含まない）。
- **if_none_match** (*str | None*) -

    アーティファクトのダウンロードを条件付きにする ETag 値。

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
    result = client.pipelines.get_pipeline_run_cell_artifact(
        pipeline_id="pl-xxxxxxxx",
        run_id="run-xxxxxxxx",
        cell_id="00000000-0000-0000-0000-000000000001",
        artifact_id="artifact-xxxxxxxx",
    )
```
