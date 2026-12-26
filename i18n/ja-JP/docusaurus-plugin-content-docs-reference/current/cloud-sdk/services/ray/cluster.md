---
title: "cluster() | Cloud"
slug: /cloud-sdk/services/ray/cluster
sidebar_label: "cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Ray に接続し、コンテキストの終了時に stop() を呼び出すコンテキストマネージャーです。 | Cloud"
sidebar_position: 434
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cluster()

Ray に接続し、コンテキストの終了時に stop() を呼び出すコンテキストマネージャーです。

Ray のフェーズ全体が完了したときに、``with`` ブロックの終了と同時にリモートのコンパニオンクラスターを終了させ、課金を停止したい場合は、これを選択してください。セルをまたいでリモートクラスターをウォームな状態に保ちながら対話的に探索するには、代わりに ``connect()`` を使用してください。

## Request syntax\{#request-syntax}

```python
cluster(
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
) -> Iterator[ClientContext]
```

**PARAMETERS:**

- **head_cu** (*int | None*) -

    Ray ヘッドに割り当てられるコンピュートユニットの数。
- **worker_cu** (*int | None*) -

    Ray ワーカー用のコンピュートユニット。
- **worker_count** (*int | None*) -

    Ray クラスター内のワーカーの数。
- **use_gpu** (*bool*) -

    `use_gpu` 引数。
- **rpc_timeout** (*float*) -

    gRPC 呼び出しに適用されるタイムアウト (秒)。
- **max_transient_unavailable** (*int*) -

    クラスタを待機している間の一時的な `UNAVAILABLE` エラーに対する最大リトライ回数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    各 `PrepareStatus` の更新を受け取るオプションのコールバック。
- **reconnect_grace_period** (*int | None*) -

    Ray Client の再接続猶予期間（秒単位）。
- **force_rebuild** (*bool*) -

    コンピュートクラスタの再ビルドを強制するかどうか。
- **target** (*str | None*) -

    明示的に指定された gRPC ターゲットのエンドポイント。
- **insecure** (*bool | None*) -

    安全でないプレーンテキストの gRPC チャネルを使用するかどうか。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    `(name, value)` のペアとして指定された追加の gRPC チャネルオプション。
- **root_certificates** (*bytes | None*) -

    TLS の検証時に使用する PEM エンコードされたルート証明書。
- **_metadata** (*Sequence[tuple[str, str]] | None*) -

    Ray Client リクエストに含まれる追加の gRPC メタデータのキー/値ペア。
- **ray_init_kwargs** -

    `ray.init()` に転送される追加のキーワード引数。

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

*Iterator[ClientContext]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    with client.ray.cluster(worker_cu=2, worker_count=2):
        result = client.ray.run(lambda: "hello from Ray", num_cpus=0)
```
