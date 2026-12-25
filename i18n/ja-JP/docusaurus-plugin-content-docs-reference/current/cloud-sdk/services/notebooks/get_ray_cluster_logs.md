---
title: "get_ray_cluster_logs() | Cloud"
slug: /cloud-sdk/services/notebooks/get_ray_cluster_logs
sidebar_label: "get_ray_cluster_logs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Ray クラスターの Loki ログを取得します。デフォルトではシステムのハートビートノイズを除外します (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/logs)。 | Cloud"
sidebar_position: 203
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_ray_cluster_logs()

Ray クラスターの Loki ログを取得します。デフォルトではシステムのハートビートノイズを除外します (GET /v2/ray/clusters/\{rayJobId\}/ray-history/logs)。

## Request syntax\{#request-syntax}

```python
get_ray_cluster_logs(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    start: int | None = None,
    end: int | None = None,
    pod: str | None = None,
    node_id: str | None = None,
    worker_id: str | None = None,
    actor_id: str | None = None,
    role: str | None = None,
    include_system: bool | None = None,
    keyword: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/logs`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    Rayジョブの識別子。
- **project_id** (*str | None*) -

    Zilliz Cloudプロジェクトの識別子。
- **region_id** (*str | None*) -

    `aws-us-west-2` などのクラウドリージョンの識別子。
- **start** (*int | None*) -

    時間範囲の開始。UTCエポックタイムスタンプ（ミリ秒）で指定します。
- **end** (*int | None*) -

    終了タイムスタンプ。UTCエポックミリ秒で指定します。
- **pod** (*str | None*) -

    返されるRayログを特定のポッド名に限定します。
- **node_id** (*str | None*) -

    ノードIDでRayログをフィルタリングします。
- **worker_id** (*str | None*) -

    Rayログを指定されたワーカーIDに限定します。
- **actor_id** (*str | None*) -

    Rayログのフィルタリングに使用するアクターID。
- **role** (*str | None*) -

    Rayログを指定されたロール（`driver`、`worker`、`runtime-env`、`system`）に限定します。
- **include_system** (*bool | None*) -

    `ray-system`のハートビートログを含めるかどうか。デフォルトでは除外されます。
- **keyword** (*str | None*) -

    ログ行のフィルタリングに使用するオプションの部分文字列。
- **limit** (*int | None*) -

    返される項目数の上限。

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
    result = client.notebooks.get_ray_cluster_logs(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
