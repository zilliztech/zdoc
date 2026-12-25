---
title: "create_query_cluster() | Cloud"
slug: /cloud-sdk/services/clusters/create_query_cluster
sidebar_label: "create_query_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`POST /v2/clusters/createOnDemandCluster` を介してオンデマンドクラスタを作成します。 | Cloud"
sidebar_position: 71
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_query_cluster()

`POST /v2/clusters/createOnDemandCluster` を介してオンデマンドクラスタを作成します。

## Request syntax\{#request-syntax}

```python
create_query_cluster(
    project_id: str,
    region_id: str,
    cu_size: int,
    cluster_name: str,
    auto_suspend: str | None = None,
    max_query_node_cu: int | None = None,
    max_query_node_replicas: int | None = None,
    description: str | None = None,
    keep_warm: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createOnDemandCluster`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    新しいクラスター用の Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str*) -

    **[REQUIRED]**

    クラスターが作成されるクラウドリージョンの識別子（例: `aws-us-west-2`）。
- **cu_size** (*int*) -

    **[REQUIRED]**

    クラスターに割り当てられるコンピューティングユニット（CU）のサイズ。
- **cluster_name** (*str*) -

    **[REQUIRED]**

    オンデマンドクラスターに割り当てる名前。
- **auto_suspend** (*str | None*) -

    アイドル時の自動停止ウィンドウの期間文字列（例: `60s`、`5m`、`1h`、`10d`）。
- **max_query_node_cu** (*int | None*) -

    クエリノードで使用可能な最大コンピューティングユニット数。
- **max_query_node_replicas** (*int | None*) -

    実行できるクエリノードレプリカの最大数。
- **description** (*str | None*) -

    作成するクラスタの任意の説明。
- **keep_warm** (*Mapping[str, Any] | None*) -

    クラスタの任意のキープウォームスケジュール。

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
    result = client.clusters.create_query_cluster(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        cu_size=8,
        cluster_name="my-cluster",
    )
```
