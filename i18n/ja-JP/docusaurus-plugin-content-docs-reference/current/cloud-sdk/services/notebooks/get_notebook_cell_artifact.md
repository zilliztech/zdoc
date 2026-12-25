---
title: "get_notebook_cell_artifact() | Cloud"
slug: /cloud-sdk/services/notebooks/get_notebook_cell_artifact
sidebar_label: "get_notebook_cell_artifact()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}` を通じて、Notebook実行セルによって生成されたバイナリ成果物をストリーミングします。 | Cloud"
sidebar_position: 194
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_notebook_cell_artifact()

`GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}` を通じて、Notebook実行セルによって生成されたバイナリ成果物をストリーミングします。

## Request syntax\{#request-syntax}

```python
get_notebook_cell_artifact(
    notebook_id: str,
    execution_id: str,
    cell_id: str,
    artifact_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    byte_start: int | None = None,
    byte_end: int | None = None,
    if_none_match: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    アーティファクトを含む Notebook の識別子。
- **execution_id** (*str*) -

    **[REQUIRED]**

    Notebook または Pipeline の実行 ID。
- **cell_id** (*str*) -

    **[REQUIRED]**

    Notebook セルの識別子。UUID 文字列で指定します。
- **artifact_id** (*str*) -

    **[REQUIRED]**

    ストリーミングするセルアーティファクトの識別子。
- **project_id** (*str | None*) -

    リクエスト対象の Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例: `aws-us-west-2`）。
- **byte_start** (*int | None*) -

    部分的なアーティファクトダウンロードの開始バイトオフセット。
- **byte_end** (*int | None*) -

    部分的なアーティファクトダウンロードの終了バイトオフセット（この値は含まれません）。
- **if_none_match** (*str | None*) -

    アーティファクトのダウンロードを条件付きにするために使用される ETag 値。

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
    result = client.notebooks.get_notebook_cell_artifact(
        notebook_id="nb-xxxxxxxx",
        execution_id="nbe-xxxxxxxx",
        cell_id="00000000-0000-0000-0000-000000000001",
        artifact_id="artifact-xxxxxxxx",
    )
```
