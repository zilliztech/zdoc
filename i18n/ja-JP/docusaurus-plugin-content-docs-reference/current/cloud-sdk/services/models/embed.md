---
title: "embed() | Cloud"
slug: /cloud-sdk/services/models/embed
sidebar_label: "embed()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Unified Model Gateway を通じてテキスト埋め込みを生成します（`POST /v2/model/embeddings`）。 | Cloud"
sidebar_position: 386
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# embed()

Unified Model Gateway を通じてテキスト埋め込みを生成します（`POST /v2/model/embeddings`）。

## Request syntax\{#request-syntax}

```python
embed(
    texts: str | Sequence[str],
    model: str,
    encoding_format: str | None = None,
    dimensions: int | None = None,
    input_type: str | None = None,
    extra_body: Mapping[str, Any] | None = None,
    timeout: float | tuple[float, float] | None = None,
    headers: Mapping[str, str] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **texts** (*str | Sequence[str]*) -

    **[REQUIRED]**

    埋め込む単一のテキスト、またはテキストのシーケンス。
- **model** (*str*) -

    **[REQUIRED]**

    使用する埋め込みモデルの識別子（例: `openai/text-embedding-3-small`）。
- **encoding_format** (*str | None*) -

    出力埋め込みのエンコードに使用する形式（例: `float`）。
- **dimensions** (*int | None*) -

    出力内の各埋め込みの次元数。
- **input_type** (*str | None*) -

    埋め込み入力タイプを示すヒント（例: `search_query` または `search_document`）。
- **headers** (*Mapping[str, str] | None*) -

    Model Gateway リクエストに含める追加の HTTP ヘッダー。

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
    result = client.models.embed(
        ["Zilliz Cloud manages scalable vector search."],
        model="openai/text-embedding-3-small",
        dimensions=1536,
    )
```
