---
title: "get_ray_cluster_metrics_bundle() | Cloud"
slug: /cloud-sdk/services/notebooks/get_ray_cluster_metrics_bundle
sidebar_label: "get_ray_cluster_metrics_bundle()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "1 回のリクエストで、Ray クラスターの複数の pod ごとのテレメトリ時系列を取得します (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/metrics/bundle)。 | Cloud"
sidebar_position: 205
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_ray_cluster_metrics_bundle()

1 回のリクエストで、Ray クラスターの複数の pod ごとのテレメトリ時系列を取得します (GET /v2/ray/clusters/\{rayJobId\}/ray-history/metrics/bundle)。

## Request syntax\{#request-syntax}

```python
get_ray_cluster_metrics_bundle(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    start: int | None = None,
    end: int | None = None,
    metrics: list[str] | None = None,
    step_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/metrics/bundle`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    テレメトリメトリクスバンドルを要求するクラスターの Ray ジョブ識別子。
- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    リクエストで指定されるクラウドリージョン識別子（例：`aws-us-west-2`）。
- **start** (*int | None*) -

    返されるメトリクスの開始タイムスタンプ（UTC エポックミリ秒）。
- **end** (*int | None*) -

    終了を示すタイムスタンプ（UTC エポックミリ秒）。
- **metrics** (*list[str] | None*) -

    結果に含めるメトリクスの名前。
- **step_seconds** (*int | None*) -

    返される系列のメトリクスポイント間の間隔（秒）。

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
    result = client.notebooks.get_ray_cluster_metrics_bundle(ray_job_id="rayjob-xxxxxxxx")
```
