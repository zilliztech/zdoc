---
title: "update_pipeline() | Cloud"
slug: /cloud-sdk/services/pipelines/update_pipeline
sidebar_label: "update_pipeline()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`PATCH /v2/pipelines/{pipelineId}` を介して公開済み Pipeline を変更します。 | Cloud"
sidebar_position: 303
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_pipeline()

`PATCH /v2/pipelines/{pipelineId}` を介して公開済み Pipeline を変更します。

## Request syntax\{#request-syntax}

```python
update_pipeline(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    description: str | None = None,
    notebook_version_id: str | None = None,
    run_as_principal_id: str | None = None,
    general_spec_id: str | None = None,
    clear_general_spec: bool | None = None,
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

**RESTFUL API:** RESTful API operation: `PATCH /v2/pipelines/{pipelineId}`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**

    更新する Pipeline の ID。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクト ID。
- **region_id** (*str | None*) -

    クラウドリージョンの ID（例：`aws-us-west-2`）。
- **name** (*str | None*) -

    Pipeline の置き換え名。
- **description** (*str | None*) -

    Pipeline の省略可能な説明。
- **notebook_version_id** (*str | None*) -

    変更不可の HISTORY Notebook バージョンの ID。
- **run_as_principal_id** (*str | None*) -

    Pipeline 実行の実行アイデンティティとして使用されるプリンシパル ID。
- **general_spec_id** (*str | None*) -

    Pipeline に割り当てられた汎用コンピュート仕様の識別子。
- **clear_general_spec** (*bool | None*) -

    true の場合、Pipeline に割り当てられた汎用コンピュート仕様を削除します。
- **default_params** (*Mapping[str, Any] | None*) -

    Pipeline 実行にデフォルトで適用されるランタイムパラメータ。
- **max_concurrent_runs** (*int | None*) -

    同時に実行できる Pipeline 実行数の上限。
- **queue_enabled** (*bool | None*) -

    同時実行数の上限に達したときに Pipeline の実行をキューに入れるかどうか。
- **max_queue_size** (*int | None*) -

    キューで待機できる Pipeline 実行数の上限。
- **run_timeout_minutes** (*int | None*) -

    Pipeline 実行の制限時間（分単位、1～1440）。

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
    result = client.pipelines.update_pipeline(
        pipeline_id="pl-xxxxxxxx",
        name="my-pipeline",
        notebook_version_id="nbv-xxxxxxxx",
        run_timeout_minutes=60,
    )
```
