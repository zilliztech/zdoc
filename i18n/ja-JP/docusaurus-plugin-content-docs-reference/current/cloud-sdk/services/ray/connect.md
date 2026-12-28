---
title: "connect() | Cloud"
slug: /cloud-sdk/services/ray/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "50ms のバージョンプリフライト付きで ComputeProxy/Prepare を通じて Ray クラスターを準備し、その後 ray.init() を介して接続を確立します。 | Cloud"
sidebar_position: 435
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

50ms のバージョンプリフライト付きで ComputeProxy/Prepare を通じて Ray クラスターを準備し、その後 ray.init() を介して接続を確立します。

クラスタサイズを固定する場合は、worker_cu（1、2、4、または 8）を worker_count とともに渡します。head_cu を指定しない場合、デフォルトは worker_cu になります。サービスデフォルトを使用するには 3 つの引数をすべて省略してください。`with client.ray.connect() as ray_ctx:` ブロックを抜けると、ローカルの Ray Client セッションのみが切断され、リモートクラスタはウォームな状態のまま維持されます。終了時にリモートのコンパニオンクラスタを自動的に停止するには、`client.ray.cluster()` を使用してください。

## Request syntax\{#request-syntax}

```python
connect(
    head_cu: int | None = None,
    worker_cu: int | None = None,
    worker_count: int | None = None,
    use_gpu: bool = False,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    reconnect_grace_period: int | None = None,
    force_rebuild: bool = False,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    _metadata: Sequence[tuple[str, str]] | None = None,
    **ray_init_kwargs,
) -> ClientContext
```

**PARAMETERS:**

- **head_cu** (*int | None*) -

    Rayヘッドのコンピュートユニット数。
- **worker_cu** (*int | None*) -

    Rayワーカーに割り当てるコンピュートユニット。
- **worker_count** (*int | None*) -

    クラスター内のRayワーカーノード数。
- **use_gpu** (*bool*) -

    `use_gpu` 引数。
- **rpc_timeout** (*float*) -

    gRPCリクエストに適用される呼び出しごとのタイムアウト（秒）。
- **max_transient_unavailable** (*int*) -

    クラスターを待機している間の一時的な`UNAVAILABLE`リトライの最大回数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    各ステージ更新時に`PrepareStatus`オブジェクトを受け取るオプションのコールバック。
- **reconnect_grace_period** (*int | None*) -

    Ray Clientが再接続に許可する猶予期間（秒）。
- **force_rebuild** (*bool*) -

    コンピュートクラスターの再ビルドを強制します。
- **target** (*str | None*) -

    明示的に指定された、接続先のgRPCターゲットエンドポイント。
- **insecure** (*bool | None*) -

    安全でない平文gRPCチャネルで接続します。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    `(name, value)` ペアとして指定される追加の gRPC チャネルオプション。
- **root_certificates** (*bytes | None*) -

    TLS 接続の検証に使用される PEM エンコードされたルート証明書。
- **_metadata** (*Sequence[tuple[str, str]] | None*) -

    Ray Client リクエストに付加される追加の gRPC メタデータのキー/値ペア。
- **ray_init_kwargs** -

    Ray Client セッション確立時に `ray.init()` へ転送される追加のキーワード引数。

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

*ClientContext*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [ray] extra: pip install "zilliz-sdk[ray]"
    result = client.ray.connect(
        worker_cu=2,
        worker_count=2,
    )
```
