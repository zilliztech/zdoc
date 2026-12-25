---
title: "list_ray_cluster_tasks() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_tasks
sidebar_label: "list_ray_cluster_tasks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "クラスタの Ray タスクを、親タスク ID の階層情報およびログのバイト範囲を含むページ分割リストとして取得します（GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/tasks）。 | Cloud"
sidebar_position: 240
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_tasks()

クラスタの Ray タスクを、親タスク ID の階層情報およびログのバイト範囲を含むページ分割リストとして取得します（GET /v2/ray/clusters/\{rayJobId\}/ray-history/tasks）。

## Request syntax\{#request-syntax}

```python
list_ray_cluster_tasks(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    job_id: str | None = None,
    func_name: str | None = None,
    state: str | None = None,
    parent_task_id: str | None = None,
    actor_id: str | None = None,
    node_id: str | None = None,
    worker_id: str | None = None,
    cell_execution_id: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/tasks`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    リクエストで返されるタスクを所有する Ray ジョブ。
- **project_id** (*str | None*) -

    リクエストのスコープを指定する Zilliz Cloud プロジェクト識別子。
- **region_id** (*str | None*) -

    リクエストの対象となるクラウドリージョン（例：`aws-us-west-2`）。
- **job_id** (*str | None*) -

    一覧表示される Ray タスクをフィルタリングするために使用するジョブの識別子。
- **func_name** (*str | None*) -

    実行された関数の名前で Ray タスクをフィルタリングします。
- **state** (*str | None*) -

    ライフサイクル状態が指定された値と一致する Ray 履歴レコードのみを返します。
- **parent_task_id** (*str | None*) -

    親タスク ID が指定された値と一致する Ray タスクのみを返します。
- **actor_id** (*str | None*) -

    Ray ログをフィルタリングするために使用するアクター ID。
- **node_id** (*str | None*) -

    指定された Ray ノード ID に関連付けられた Ray タスクのみを返します。
- **worker_id** (*str | None*) -

    指定された Ray ワーカー ID に関連する Ray タスクのみを返します。
- **cell_execution_id** (*str | None*) -

    セル実行の識別子。
- **after_id** (*int | None*) -

    前のページの `nextAfterId` で提供されたカーソル。`page` と組み合わせることはできません。
- **limit** (*int | None*) -

    1 ページあたりに返される項目の最大数。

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

**ITERATION:** `iter_ray_cluster_tasks(...)` walks every page of this operation — see [`iter_ray_cluster_tasks()`](./iter_ray_cluster_tasks.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_ray_cluster_tasks(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
