---
title: "add_cell() | Cloud"
slug: /cloud-sdk/services/notebooks/add_cell
sidebar_label: "add_cell()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "PATCH を使用して Notebook に 1 つのセルを挿入し、作成された cellId（1 ベースの位置）を返します。 | Cloud"
sidebar_position: 175
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# add_cell()

PATCH を使用して Notebook に 1 つのセルを挿入し、作成された cellId（1 ベースの位置）を返します。

## Request syntax\{#request-syntax}

```python
add_cell(
    notebook_id: str,
    code: str,
    cell_type: str | int = 'code',
    name: str | None = None,
    position: int | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    cell_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
    **kwargs,
) -> str
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    対象 Notebook の識別子。
- **code** (*str*) -

    **[REQUIRED]**

    挿入するセルのソースコード。
- **cell_type** (*str | int*) -

    作成するセルのタイプ。コードセルには `code` または `1`、Markdown セルには `markdown` または `2` を使用します。
- **name** (*str | None*) -

    セルに割り当てるオプションの名前。
- **position** (*int | None*) -

    Notebook 内の位置（1 ベースのインデックス）。
- **expected_edit_seq** (*int | None*) -

    呼び出し元が期待するノートブック編集シーケンス。楽観的並行制御を実施するために使用されます。
- **request_id** (*str | None*) -

    ノートブックの変更を冪等にするためのリクエスト ID。
- **cell_id** (*str | None*) -

    ノートブックのセルを識別する UUID 文字列。
- **project_id** (*str | None*) -

    Zilliz Cloud 内のプロジェクト識別子。
- **region_id** (*str | None*) -

    クラウドリージョンの識別子（例: `aws-us-west-2`）。
- **kwargs** -

    基盤となるクライアントまたは操作に渡される追加のキーワード引数。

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

*str*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.add_cell(
        notebook_id="nb-xxxxxxxx",
        code="print('hello from the SDK')",
    )
```
