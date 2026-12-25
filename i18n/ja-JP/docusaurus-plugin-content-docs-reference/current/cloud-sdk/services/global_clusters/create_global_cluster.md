---
title: "create_global_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/create_global_cluster
sidebar_label: "create_global_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`POST` リクエストを `/v2/globalClusters/create` に送信して、Global Cluster を作成します。 | Cloud"
sidebar_position: 105
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_global_cluster()

`POST` リクエストを `/v2/globalClusters/create` に送信して、Global Cluster を作成します。

## Request syntax\{#request-syntax}

```python
create_global_cluster(
    global_cluster_name: str,
    project_id: str,
    cu_type: str,
    primary_cluster: Mapping[str, Any],
    secondary_clusters: list[Mapping[str, Any]],
    cu_size: int | None = None,
    autoscaling: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/create`

**PARAMETERS:**

- **global_cluster_name** (*str*) -

    **[REQUIRED]**

    作成する Global Cluster の名前。
- **project_id** (*str*) -

    **[REQUIRED]**

    Zilliz Cloud プロジェクトの識別子。
- **cu_type** (*str*) -

    **[REQUIRED]**

    Global Cluster に使用するコンピュートユニット（CU）タイプ。
- **primary_cluster** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    Global Cluster のプライマリクラスタの設定。
- **secondary_clusters** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    グローバルクラスタのセカンダリクラスタ設定のリスト。
- **cu_size** (*int | None*) -

    クラスタのオプションのコンピュートユニット（CU）サイズ。
- **autoscaling** (*Mapping[str, Any] | None*) -

    クラスタに適用するオートスケーリング設定。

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
    result = client.global_clusters.create_global_cluster(
        global_cluster_name="my-global-cluster",
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        cu_type="Performance-optimized",
        primary_cluster={"clusterName": "primary", "regionId": "aws-us-west-2", "replica": 1},
        secondary_clusters=[{"clusterName": "secondary", "regionId": "aws-eu-central-1", "replica": 1}],
    )
```
