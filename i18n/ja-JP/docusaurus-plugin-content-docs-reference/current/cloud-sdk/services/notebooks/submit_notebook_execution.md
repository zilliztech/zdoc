---
title: "submit_notebook_execution() | Cloud"
slug: /cloud-sdk/services/notebooks/submit_notebook_execution
sidebar_label: "submit_notebook_execution()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ノートブックの実行を送信し、すぐに QUEUED 状態に入るようにします (POST /v2/notebooks/\\{notebookId\\}/executions)。 | Cloud"
sidebar_position: 263
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit_notebook_execution()

ノートブックの実行を送信し、すぐに QUEUED 状態に入るようにします (POST /v2/notebooks/\{notebookId\}/executions)。

## Request syntax\{#request-syntax}

```python
submit_notebook_execution(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    expected_edit_seq: int | None = None,
    cell_ids: list[str] | None = None,
    params: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/{notebookId}/executions`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    実行のために送信する Notebook の識別子。
- **project_id** (*str | None*) -

    実行の送信に使用する Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例: `aws-us-west-2`）。
- **request_id** (*str | None*) -

    Notebook の変更操作をべき等にするリクエスト ID。
- **expected_edit_seq** (*int | None*) -

    楽観的並行性制御に使用する、想定される Notebook の編集シーケンス。
- **cell_ids** (*list[str] | None*) -

    実行する Notebook セル ID の順序付きリスト。省略した場合、すべてのコードセルが実行されます。
- **params** (*Mapping[str, Any] | None*) -

    実行に渡されるランタイムパラメータ。キーと値は文字列です。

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
    result = client.notebooks.submit_notebook_execution(
        notebook_id="nb-xxxxxxxx",
        cell_ids=["00000000-0000-0000-0000-000000000001"],
        params={"env": "prod"},
    )
```
