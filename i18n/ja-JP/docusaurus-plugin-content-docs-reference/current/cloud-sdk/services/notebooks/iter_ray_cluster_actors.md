---
title: "iter_ray_cluster_actors() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_ray_cluster_actors
sidebar_label: "iter_ray_cluster_actors()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "list_ray_cluster_actors が返すすべての項目を、すべてのページにわたって順に処理します。 | Cloud"
sidebar_position: 223
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_ray_cluster_actors()

list_ray_cluster_actors が返すすべての項目を、すべてのページにわたって順に処理します。

## Request syntax\{#request-syntax}

```python
iter_ray_cluster_actors(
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
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    RayジョブID。
- **project_id** (*str | None*) -

    対象のZilliz CloudプロジェクトのID。
- **region_id** (*str | None*) -

    クラウドリージョンID（例：`aws-us-west-2`）。
- **job_id** (*str | None*) -

    ジョブID。
- **state** (*str | None*) -

    Ray履歴レコードをフィルタリングするために使用するライフサイクル状態。
- **cell_execution_id** (*str | None*) -

    セル実行の識別子。
- **search** (*str | None*) -

    大文字と小文字を区別しない検索フィルタリングに使用されるキーワード。
- **after_id** (*int | None*) -

    前のページで返された不透明なカーソル（`nextAfterId`）。`page` と併用できません。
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
    for item in client.notebooks.iter_ray_cluster_actors(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    ):
        print(item)
```
