---
title: "stream_notebook_execution() | Cloud"
slug: /cloud-sdk/services/notebooks/stream_notebook_execution
sidebar_label: "stream_notebook_execution()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "実行のセル出力差分と状態遷移をリアルタイムに送出する Server-Sent Events ストリームを開きます (`GET /v2/notebooks/{notebookId}/executions/{executionId}/stream`)。 | Cloud"
sidebar_position: 262
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stream_notebook_execution()

実行のセル出力差分と状態遷移をリアルタイムに送出する Server-Sent Events ストリームを開きます (`GET /v2/notebooks/{notebookId}/executions/{executionId}/stream`)。

## Request syntax\{#request-syntax}

```python
stream_notebook_execution(
    notebook_id: str,
    execution_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    after_seq: int | None = None,
    last_event_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/stream`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    実行ストリームの対象となるNotebookの識別子。
- **execution_id** (*str*) -

    **[REQUIRED]**

    ストリーミング中の Notebook または Pipeline の実行を識別する識別子。
- **project_id** (*str | None*) -

    ストリームリクエストに使用する Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    ストリームリクエストに使用するクラウドリージョンの識別子（例: `aws-us-west-2`）。
- **after_seq** (*int | None*) -

    SSE ストリームを再開するシーケンス番号。
- **last_event_id** (*str | None*) -

    SSE ストリームの再開位置となるイベント ID の後。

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
    for event in client.notebooks.stream_notebook_execution(
        notebook_id="nb-xxxxxxxx",
        execution_id="nbe-xxxxxxxx",
    ):
        print(event)
```
