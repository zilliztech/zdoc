---
title: "list_jobs() | Cloud"
slug: /cloud-sdk/services/jobs/list_jobs
sidebar_label: "list_jobs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "クラウドリージョン内のジョブのリストを取得します (GET /v2/jobs)。 | Cloud"
sidebar_position: 123
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_jobs()

クラウドリージョン内のジョブのリストを取得します (GET /v2/jobs)。

## Request syntax\{#request-syntax}

```python
list_jobs(
    region_id: str,
    type: str | None = None,
    page_token: str | None = None,
    page_size: int | None = None,
    status: str | None = None,
    created_after: str | None = None,
    created_before: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/jobs`

**PARAMETERS:**

- **region_id** (*str*) -

    **[REQUIRED]**

    クエリ対象のクラウドリージョンの必須識別子（例: `aws-us-west-2`）。
- **type** (*str | None*) -

    結果を指定したジョブタイプに絞り込む任意のフィルター（例: `SPARK`）。
- **page_token** (*str | None*) -

    前のページから取得した不透明なページネーションカーソル。
- **page_size** (*int | None*) -

    各ページで返される項目数を制御します。
- **status** (*str | None*) -

    返されるジョブを指定したステータスのものに絞り込む任意のステータスフィルター。
- **created_after** (*str | None*) -

    ジョブ作成時刻の下限。ISO 8601 UTC 形式で表されます。
- **created_before** (*str | None*) -

    ジョブ作成時刻の上限。ISO 8601 UTC 形式で表されます。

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
    result = client.jobs.list_jobs(
        region_id="aws-us-west-2",
        page_size=10,
    )
```
