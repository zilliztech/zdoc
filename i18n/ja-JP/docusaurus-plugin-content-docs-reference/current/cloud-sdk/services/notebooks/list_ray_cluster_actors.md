---
title: "list_ray_cluster_actors() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_actors
sidebar_label: "list_ray_cluster_actors()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Ray クラスターで作成された Ray アクターをページネーションされたリストとして取得します (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/actors)。 | Cloud"
sidebar_position: 237
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_actors()

Ray クラスターで作成された Ray アクターをページネーションされたリストとして取得します (GET /v2/ray/clusters/\{rayJobId\}/ray-history/actors)。

## Request syntax\{#request-syntax}

```python
list_ray_cluster_actors(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    job_id: str | None = None,
    state: str | None = None,
    cell_execution_id: str | None = None,
    search: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/actors`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    アクターを一覧表示するRayジョブ。
- **project_id** (*str | None*) -

    リクエストのスコープを設定するZilliz Cloudプロジェクト識別子。
- **region_id** (*str | None*) -

    リクエストに使用するクラウドリージョン識別子（例：`aws-us-west-2`）。
- **job_id** (*str | None*) -

    ジョブ識別子。
- **state** (*str | None*) -

    Ray の履歴レコードをフィルタリングするために使用されるライフサイクル状態。
- **cell_execution_id** (*str | None*) -

    セル実行の識別子。
- **search** (*str | None*) -

    検索結果をフィルタリングする、大文字と小文字を区別しないキーワード。
- **after_id** (*int | None*) -

    前のページからの不透明な継続カーソル（`nextAfterId`）。`page` と併用することはできません。
- **limit** (*int | None*) -

    返される項目数の上限を設定します。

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

**ITERATION:** `iter_ray_cluster_actors(...)` walks every page of this operation — see [`iter_ray_cluster_actors()`](./iter_ray_cluster_actors.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_ray_cluster_actors(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
