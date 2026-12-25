---
title: "update_cell() | Cloud"
slug: /cloud-sdk/services/notebooks/update_cell
sidebar_label: "update_cell()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "既存のノートブックセルのソースを変更します。必要に応じて、PATCH リクエストでそのタイプまたは名前も変更します。 | Cloud"
sidebar_position: 264
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_cell()

既存のノートブックセルのソースを変更します。必要に応じて、PATCH リクエストでそのタイプまたは名前も変更します。

## Request syntax\{#request-syntax}

```python
update_cell(
    notebook_id: str,
    cell_id: str,
    code: str,
    cell_type: str | int | None = None,
    name: str | None = None,
    expected_content_version: int | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    セルが更新される Notebook の ID。
- **cell_id** (*str*) -

    **[REQUIRED]**

    Notebook セルを識別する UUID 文字列。
- **code** (*str*) -

    **[REQUIRED]**

    セルのソースコード。
- **cell_type** (*str | int | None*) -

    セルのタイプ: コードセルの場合は `code` または `1`、Markdown セルの場合は `markdown` または `2`。
- **name** (*str | None*) -

    指定する場合、セルに割り当てる名前。
- **expected_content_version** (*int | None*) -

    呼び出し元が想定するセルコンテンツバージョン。楽観的並行性制御に使用されます。
- **expected_edit_seq** (*int | None*) -

    呼び出し元が想定する Notebook 編集シーケンス。楽観的並行性制御に使用されます。
- **request_id** (*str | None*) -

    この Notebook 変更リクエストを識別する冪等性キー。
- **project_id** (*str | None*) -

    操作のスコープを定める Zilliz Cloud プロジェクト識別子。
- **region_id** (*str | None*) -

    `aws-us-west-2` などのクラウドリージョン識別子。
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

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.update_cell(
        notebook_id="nb-xxxxxxxx",
        cell_id="00000000-0000-0000-0000-000000000001",
        code="print('updated')",
    )
```
