---
title: "query_metric() | Cloud"
slug: /cloud-sdk/services/metrics/query_metric
sidebar_label: "query_metric()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`POST /v2/clusters/{CLUSTER_ID}/metrics/query` を介して、クラスターに対して1つ以上のメトリクスクエリを実行します。 | Cloud"
sidebar_position: 125
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# query_metric()

`POST /v2/clusters/{CLUSTER_ID}/metrics/query` を介して、クラスターに対して1つ以上のメトリクスクエリを実行します。

## Request syntax\{#request-syntax}

```python
query_metric(
    cluster_id: str,
    granularity: str,
    metric_queries: list[Mapping[str, Any]],
    start: str | None = None,
    end: str | None = None,
    period: str | None = None,
    db_name: str | None = None,
    collection_name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/metrics/query`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

    メトリクスをクエリするクラスタの必須識別子。
- **granularity** (*str*) -

    **[REQUIRED]**

    メトリクスが報告される間隔。ISO 8601 の期間として指定し、最小値は `PT30S` です。
- **metric_queries** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    実行するメトリクスクエリのリスト。
- **start** (*str | None*) -

    メトリクス期間の開始。ISO 8601 UTC 形式で指定します。
- **end** (*str | None*) -

    メトリクス期間の終了（省略可能）。ISO 8601 UTC 形式で指定します。
- **period** (*str | None*) -

    メトリクス期間の長さ。ISO 8601 の期間として指定します。
- **db_name** (*str | None*) -

    メトリクスクエリに関連付けられたデータベースの名前（省略可能）。
- **collection_name** (*str | None*) -

    メトリクスクエリを絞り込むために使用するコレクション名（省略可能）。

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
    result = client.metrics.query_metric(
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        granularity="PT1M",
        metric_queries=[{"name": "REQ_SEARCH_COUNT"}],
    )
```
