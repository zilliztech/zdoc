---
title: "start() | Cloud"
slug: /cloud-sdk/services/ray/start
sidebar_label: "start()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ローカルの Ray Client セッションを開かずに、呼び出し元の Ray クラスターを明示的に起動または確保します。 | Cloud"
sidebar_position: 499
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# start()

ローカルの Ray Client セッションを開かずに、呼び出し元の Ray クラスターを明示的に起動または確保します。

ローカルに Ray がインストールされている必要はありません。ダイレクト接続クラスターは稼働し続け、``stop()`` で明示的に停止するまで課金が発生します。初期の ``ComputeProxy/Prepare`` 呼び出し後にすぐ返すには、``wait=False`` を渡します。

## Request syntax\{#request-syntax}

```python
start(
    head_cu: int | None = None,
    worker_cu: int | None = None,
    worker_count: int | None = None,
    use_gpu: bool = False,
    wait: bool = True,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> PrepareStatus
```

**PARAMETERS:**

- **head_cu** (*int | None*) -

    Ray ヘッドのコンピュートユニット。
- **worker_cu** (*int | None*) -

    Ray ワーカーのコンピュートユニット。
- **worker_count** (*int | None*) -

    Ray ワーカーの数。
- **use_gpu** (*bool*) -

    `use_gpu` 引数。
- **wait** (*bool*) -

    操作が終了状態に達するまで待機します。
- **rpc_timeout** (*float*) -

    gRPC 呼び出しのタイムアウト（秒）。
- **max_transient_unavailable** (*int*) -

    クラスタを待機中に一時的な `UNAVAILABLE` を再試行する最大回数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    各 `PrepareStatus` の更新時に呼び出される任意のコールバック。
- **target** (*str | None*) -

    明示的な gRPC ターゲットエンドポイント。
- **insecure** (*bool | None*) -

    非セキュア（平文）の gRPC チャネルを使用します。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    `(name, value)` ペアとして指定する追加の gRPC チャネルオプション。
- **root_certificates** (*bytes | None*) -

    TLS 検証用の PEM エンコードされたルート証明書。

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

*PrepareStatus*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.ray.start(wait=True)
```
