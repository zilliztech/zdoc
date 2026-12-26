---
title: "prepare() | Cloud"
slug: /cloud-sdk/services/spark/prepare
sidebar_label: "prepare()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ComputeProxy/Prepare(ENGINE_SPARK) を呼び出し、READY になるまで、またはリクエストが失敗するまでポーリングします。 | Cloud"
sidebar_position: 445
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# prepare()

ComputeProxy/Prepare(ENGINE_SPARK) を呼び出し、READY になるまで、またはリクエストが失敗するまでポーリングします。

## Request syntax\{#request-syntax}

```python
prepare(
    driver_cu: int | None = None,
    executor_cu: int | None = None,
    executor_count: int | None = None,
    use_gpu: bool = False,
    client_engine_version: str | None = None,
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

- **driver_cu** (*int | None*) -

    ドライバーに割り当てられるコンピュートユニット。
- **executor_cu** (*int | None*) -

    Spark エグゼキューターに割り当てられるコンピュートユニット。
- **executor_count** (*int | None*) -

    使用する Spark エグゼキューターの数。
- **use_gpu** (*bool*) -

    `use_gpu` 引数。
- **client_engine_version** (*str | None*) -

    互換性の事前チェックに使用されるクライアントエンジンのバージョン。
- **wait** (*bool*) -

    操作が終了状態に達するまで待機します。
- **rpc_timeout** (*float*) -

    gRPC 呼び出しに適用されるタイムアウト（秒単位）。
- **max_transient_unavailable** (*int*) -

    クラスタを待機している間の一時的な `UNAVAILABLE` エラーに対する最大リトライ回数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    各 `PrepareStatus` 更新を受け取るオプションのコールバック。
- **target** (*str | None*) -

    gRPC 接続の明示的なエンドポイントターゲット。
- **insecure** (*bool | None*) -

    有効にすると、平文（安全でない）gRPC チャネルを使用します。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    `(name, value)` ペアとして指定される追加の gRPC チャネルオプション。
- **root_certificates** (*bytes | None*) -

    TLS の検証に使用される PEM エンコードされたルート証明書。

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
    result = client.spark.prepare(
        executor_cu=2,
        executor_count=2,
    )
```
