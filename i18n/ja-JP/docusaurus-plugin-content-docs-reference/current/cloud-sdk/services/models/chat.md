---
title: "chat() | Cloud"
slug: /cloud-sdk/services/models/chat
sidebar_label: "chat()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Unified Model Gateway にチャット補完リクエストを送信します（`POST /v2/model/chat/completions`）。 | Cloud"
sidebar_position: 384
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# chat()

Unified Model Gateway にチャット補完リクエストを送信します（`POST /v2/model/chat/completions`）。

## Request syntax\{#request-syntax}

```python
chat(
    messages: Sequence[Mapping[str, Any]],
    model: str,
    temperature: float | None = None,
    max_tokens: int | None = None,
    stream: bool = False,
    extra_body: Mapping[str, Any] | None = None,
    timeout: float | tuple[float, float] | None = None,
    headers: Mapping[str, str] | None = None,
) -> dict[str, Any] | Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **messages** (*Sequence[Mapping[str, Any]]*) -

    **[REQUIRED]**

    送信するメッセージ。OpenAIチャットメッセージ形式でフォーマットされます。
- **model** (*str*) -

    **[REQUIRED]**

    使用するチャットモデルの識別子（例：`openai/gpt-4o-mini`）。
- **temperature** (*float | None*) -

    チャット補完のためのオプションのサンプリング温度。
- **max_tokens** (*int | None*) -

    チャット補完に許可される最大トークン数。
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

*dict[str, Any] | Iterator[dict[str, Any]]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    reply = client.models.chat(
        [{"role": "user", "content": "Summarize how On-Demand Kite works."}],
        model="openai/gpt-4o-mini",
        temperature=0.2,
        max_tokens=256,
    )
    print(reply["choices"][0]["message"]["content"])

    with client.models.chat(
        [{"role": "user", "content": "Give 3 tips for vector indexing."}],
        model="openai/gpt-4o-mini",
        stream=True,
    ) as stream:
        for chunk in stream:
            print(chunk)
```
