---
title: "run_cells() | Cloud"
slug: /cloud-sdk/services/notebooks/run_cells
sidebar_label: "run_cells()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "オプションのランタイムパラメータを使用して選択した Notebook セルを実行し、必要に応じて操作が終了状態に達するまで待機します。 | Cloud"
sidebar_position: 257
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run_cells()

オプションのランタイムパラメータを使用して選択した Notebook セルを実行し、必要に応じて操作が終了状態に達するまで待機します。

## Request syntax\{#request-syntax}

```python
run_cells(
    notebook_id: str,
    cell_ids: Sequence[str] | None = None,
    params: Mapping[str, str] | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    poll_interval: float = 1,
    timeout: float | None = 300,
    wait: bool = True,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    セルが実行される Notebook の識別子。
- **cell_ids** (*Sequence[str] | None*) -

    実行する Notebook セルの ID を順番に指定します。省略した場合は、すべてのコードセルが実行されます。
- **params** (*Mapping[str, str] | None*) -

    Notebook 実行のためのランタイムパラメータの文字列キーと値のペア。
- **expected_edit_seq** (*int | None*) -

    呼び出し元が期待する Notebook の編集シーケンス。楽観的同時実行制御に使用されます。
- **request_id** (*str | None*) -

    Notebook の変更を冪等にするために使用されるリクエスト ID。
- **wait** (*bool*) -

    有効にすると、Notebook の実行が終了状態に達するまでポーリングします。
- **project_id** (*str | None*) -

    リクエストの対象となる Zilliz Cloud プロジェクトの識別子。
- **region_id** (*str | None*) -

    `aws-us-west-2` などのクラウドリージョン識別子。
- **request_timeout** (*float | tuple[float, float] | None*) -

    各リクエストの HTTP タイムアウト（秒単位）。`None` の場合はクライアントのデフォルト値が適用されます。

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

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.run_cells(
        notebook_id="nb-xxxxxxxx",
        cell_ids=["00000000-0000-0000-0000-000000000001"],
        params={"env": "prod"},
        wait=True,
        poll_interval=1.0,
        timeout=300.0,
    )
```
