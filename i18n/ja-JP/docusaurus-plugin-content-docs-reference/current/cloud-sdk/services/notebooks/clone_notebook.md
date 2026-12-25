---
title: "clone_notebook() | Cloud"
slug: /cloud-sdk/services/notebooks/clone_notebook
sidebar_label: "clone_notebook()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "既存の Notebook のセル、コンピュートスペック、デフォルト環境をクローンして、新しい Notebook を作成します（POST /v2/notebooks/\\{notebookId\\}/clone）。 | Cloud"
sidebar_position: 178
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# clone_notebook()

既存の Notebook のセル、コンピュートスペック、デフォルト環境をクローンして、新しい Notebook を作成します（POST /v2/notebooks/\{notebookId\}/clone）。

## Request syntax\{#request-syntax}

```python
clone_notebook(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    name: str | None = None,
    folder_id: str | None = None,
    version_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/{notebookId}/clone`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    クローンするNotebookの識別子。
- **project_id** (*str | None*) -

    Zilliz Cloudプロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョン識別子（例：`aws-us-west-2`）。
- **request_id** (*str | None*) -

    Notebook のクローン操作を冪等にするための任意のリクエスト識別子。
- **name** (*str | None*) -

    リソースを識別する名前。
- **folder_id** (*str | None*) -

    Notebook フォルダーの識別子。サポートされている場合、空文字列を指定するとプロジェクトルートが選択されます。
- **version_id** (*str | None*) -

    クローンする Notebook の任意のバージョン識別子。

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
    result = client.notebooks.clone_notebook(
        notebook_id="nb-xxxxxxxx",
        name="my-notebook-copy",
    )
```
