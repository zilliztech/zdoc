---
title: "list_ray_cluster_workers() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_workers
sidebar_label: "list_ray_cluster_workers()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Ray クラスタに属する Ray ワーカープロセスのページ分割されたコレクションを返します（GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/workers）。 | Cloud"
sidebar_position: 241
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_workers()

Ray クラスタに属する Ray ワーカープロセスのページ分割されたコレクションを返します（GET /v2/ray/clusters/\{rayJobId\}/ray-history/workers）。

## Request syntax\{#request-syntax}

```python
list_ray_cluster_workers(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    node_id: str | None = None,
    job_id: str | None = None,
    state: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/workers`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    ワーカープロセスが一覧表示される Ray ジョブの識別子。
- **project_id** (*str | None*) -

    Ray ワーカープロセスを一覧表示する Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クエリ対象のクラウドリージョンの識別子（例: `aws-us-west-2`）。
- **node_id** (*str | None*) -

    返されるワーカープロセスをフィルタリングするために使用される Ray ノード ID。
- **job_id** (*str | None*) -

    Ray ワーカープロセスを一覧表示するときに一致させるジョブの識別子。
- **state** (*str | None*) -

    返される Ray 履歴レコードをフィルタリングするために使用されるライフサイクル状態。
- **after_id** (*int | None*) -

    前のページに対して返された不透明なページネーションカーソル（`nextAfterId`）。`page` と組み合わせることはできません。
- **limit** (*int | None*) -

    1 ページあたりに返す Ray ワーカーレコードの最大数。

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

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_ray_cluster_workers(...)` walks every page of this operation — see [`iter_ray_cluster_workers()`](./iter_ray_cluster_workers.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_ray_cluster_workers(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
