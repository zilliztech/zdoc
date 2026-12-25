---
title: "iter_project_pipeline_runs() | Cloud"
slug: /cloud-sdk/services/pipelines/iter_project_pipeline_runs
sidebar_label: "iter_project_pipeline_runs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "イテレータを使用して、`list_project_pipeline_runs` のすべての結果をページ単位で取得します。 | Cloud"
sidebar_position: 290
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_project_pipeline_runs()

イテレータを使用して、`list_project_pipeline_runs` のすべての結果をページ単位で取得します。

## Request syntax\{#request-syntax}

```python
iter_project_pipeline_runs(
    project_id: str | None = None,
    region_id: str | None = None,
    pipeline_id: str | None = None,
    notebook_id: str | None = None,
    trigger_type: str | None = None,
    states: list[str] | None = None,
    search: str | None = None,
    include_interactive: bool | None = None,
    execution_mode: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str | None*) -

    Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子。例：`aws-us-west-2`。
- **pipeline_id** (*str | None*) -

    対象 Pipeline の識別子。
- **notebook_id** (*str | None*) -

    Notebook の識別子。
- **trigger_type** (*str | None*) -

    指定したトリガータイプを持つ Pipeline の実行結果に限定します。
- **states** (*list[str] | None*) -

    指定した実行状態にある Pipeline の実行結果に限定します。
- **search** (*str | None*) -

    大文字と小文字を区別せずに一致するキーワードフィルター。
- **include_interactive** (*bool | None*) -

    インタラクティブな Notebook の実行を Pipeline の実行とあわせて含めるかどうか。
- **execution_mode** (*str | None*) -

    実行モードで結果をフィルタします。`BATCH` は Pipeline の実行を、`INTERACTIVE` は Notebook の実行を選択します。
- **after_id** (*str | None*) -

    前のページからのカーソルトークン（`nextAfterId`）。`page` と併用することはできません。
- **page** (*int | None*) -

    取得するページインデックス。1 から 10000 の範囲で 1 始まりの番号を使用します。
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
    for item in client.pipelines.iter_project_pipeline_runs(limit=10):
        print(item)
```
