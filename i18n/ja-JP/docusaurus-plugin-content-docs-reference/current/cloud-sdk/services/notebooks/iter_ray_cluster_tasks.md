---
title: "iter_ray_cluster_tasks() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_ray_cluster_tasks
sidebar_label: "iter_ray_cluster_tasks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "list_ray_cluster_tasks が返すすべての項目をページ単位で処理します。 | Cloud"
sidebar_position: 224
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_ray_cluster_tasks()

list_ray_cluster_tasks が返すすべての項目をページ単位で処理します。

## Request syntax\{#request-syntax}

```python
iter_ray_cluster_tasks(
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
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    タスクが一覧表示される Ray ジョブの識別子。
- **project_id** (*str | None*) -

    クエリ対象の Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョン識別子（例: `aws-us-west-2`）。
- **job_id** (*str | None*) -

    ジョブ識別子。
- **func_name** (*str | None*) -

    結果を、関数名がこの値と一致する Ray タスクに限定します。
- **state** (*str | None*) -

    Ray 履歴レコードをフィルタリングするために使用されるライフサイクル状態。
- **parent_task_id** (*str | None*) -

    この親タスク ID を持つ Ray タスクに結果を絞り込みます。
- **actor_id** (*str | None*) -

    Ray ログのフィルタリングに使用するアクター ID。
- **node_id** (*str | None*) -

    特定の Ray ノード ID でフィルタリングします。
- **worker_id** (*str | None*) -

    フィルターとして使用する Ray ワーカー ID。
- **cell_execution_id** (*str | None*) -

    セル実行の識別子。
- **after_id** (*int | None*) -

    前のページで `nextAfterId` として返された不透明なカーソル。`page` と併用することはできません。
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

*Iterator[dict[str, Any]]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    for item in client.notebooks.iter_ray_cluster_tasks(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    ):
        print(item)
```
