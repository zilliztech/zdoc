---
title: "cluster() | Cloud"
slug: /cloud-sdk/services/spark/cluster
sidebar_label: "cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "接続済みの SparkSession を提供し、ブロックを抜けるときに stop() を呼び出すコンテキストマネージャー。 | Cloud"
sidebar_position: 443
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cluster()

接続済みの SparkSession を提供し、ブロックを抜けるときに stop() を呼び出すコンテキストマネージャー。

完全な Spark フェーズで、``with`` ブロックの終了直後にリモートコンパニオンクラスターを終了して課金を停止する場合は、このコンテキストマネージャーを使用します。セルをまたいでウォーム状態のリモートクラスターを維持する対話的な探索には、代わりに ``connect()`` を使用してください。

## Request syntax\{#request-syntax}

```python
cluster(
    driver_cu: int | None = None,
    executor_cu: int | None = None,
    executor_count: int | None = None,
    use_gpu: bool = False,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    collect_row_limit: int | None = 100000,
    enable_row_cap: bool = True,
    enable_progress: bool = True,
    enable_cell_tags: bool = True,
    session_tags: Sequence[str] = (),
    max_retries: int | None = None,
    force_rebuild: bool = False,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    user_id: str | None = None,
    session_id: str | None = None,
    params: Mapping[str, str] | None = None,
    frame_output: Callable[[Any], dict[str, Any]] | None = None,
    interrupt: bool = True,
) -> Iterator[SparkSession]
```

**PARAMETERS:**

- **driver_cu** (*int | None*) -

    Spark ドライバーに割り当てられるコンピュートユニット。
- **executor_cu** (*int | None*) -

    各 Spark エグゼキューターに割り当てられるコンピュートユニット。
- **executor_count** (*int | None*) -

    クラスターに使用される Spark エグゼキューターの数。
- **use_gpu** (*bool*) -

    `use_gpu` 引数。
- **rpc_timeout** (*float*) -

    各 gRPC 呼び出しに適用されるタイムアウト（秒）。
- **max_transient_unavailable** (*int*) -

    クラスターを待機している間の一時的な `UNAVAILABLE` エラーの最大リトライ回数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    各 `PrepareStatus` 更新を受け取るオプションのコールバック。
- **collect_row_limit** (*int | None*) -

    Spark DataFrame アクションが収集できる行数の上限を設定します。
- **enable_row_cap** (*bool*) -

    収集された行に対するクライアント側の上限が適用されるかどうか。
- **enable_progress** (*bool*) -

    Spark の進捗出力を表示するかどうかを制御します。
- **enable_cell_tags** (*bool*) -

    Spark リクエストにセル相関タグを付与するかどうかを制御します。
- **session_tags** (*Sequence[str]*) -

    Spark セッションに付与する追加タグ。
- **max_retries** (*int | None*) -

    最大再試行回数。
- **force_rebuild** (*bool*) -

    コンピュートクラスターを強制的に再構築します。
- **target** (*str | None*) -

    接続用の明示的な gRPC ターゲットエンドポイント。
- **insecure** (*bool | None*) -

    安全でない平文の gRPC チャネルで接続するかどうか。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    `(name, value)` ペアとして提供される追加の gRPC チャネルオプション。
- **root_certificates** (*bytes | None*) -

    TLS の検証に使用する PEM エンコードされたルート証明書。
- **user_id** (*str | None*) -

    組織メンバーのユーザー ID。
- **session_id** (*str | None*) -

    使用する Spark Connect セッションの識別子。
- **params** (*Mapping[str, str] | None*) -

    Spark Connect チャネルの追加パラメータ。
- **frame_output** (*Callable[[Any], dict[str, Any]] | None*) -

    Spark DataFrame の結果を辞書に変換するオプションの呼び出し可能オブジェクト。
- **interrupt** (*bool*) -

    セッションの停止またはクローズ時に、実行中の Spark ステートメントを中断するかどうか。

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

*Iterator[SparkSession]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    with client.spark.cluster(executor_cu=2, executor_count=2) as spark:
        spark.read.parquet("volume://incoming/docs.parquet").show()
```
