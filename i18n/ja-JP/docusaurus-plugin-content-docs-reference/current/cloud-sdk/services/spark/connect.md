---
title: "connect() | Cloud"
slug: /cloud-sdk/services/spark/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ComputeProxy/Prepare を介してクラスターを準備し、それに接続された SparkSession を返します。 | Cloud"
sidebar_position: 444
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

ComputeProxy/Prepare を介してクラスターを準備し、それに接続された SparkSession を返します。

固定のクラスターサイズで実行するには、`executor_cu`（1、2、4、または 8）を `executor_count` と一緒に指定します。`driver_cu` を省略した場合、デフォルトは `executor_cu` です。3 つすべてを省略するとサービスのデフォルトが使用されます。``with client.spark.connect() as spark:`` ブロックを終了すると、ローカルの Spark セッションのみが閉じられ、ウォーム状態のリモートクラスターは実行されたままになります。終了時にリモートコンパニオンクラスターを自動的に停止するには、``client.spark.cluster()`` を使用します。

## Request syntax\{#request-syntax}

```python
connect(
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
) -> SparkSession
```

**PARAMETERS:**

- **driver_cu** (*int | None*) -

    Spark ドライバーに割り当てられるコンピュートユニット。
- **executor_cu** (*int | None*) -

    `executor_count` とともに使用して固定クラスターサイズを選択する、エグゼキューターのコンピュートユニット（1、2、4、または 8）。
- **executor_count** (*int | None*) -

    固定クラスターサイズを選択するときに使用する Spark エグゼキューターの数。
- **use_gpu** (*bool*) -

    `use_gpu` 引数。
- **rpc_timeout** (*float*) -

    gRPC 呼び出しの制限時間（秒）。
- **max_transient_unavailable** (*int*) -

    クラスタを待機している間の一時的な `UNAVAILABLE` エラーに対するリトライの上限。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    指定された場合、各 `PrepareStatus` 更新を受け取るコールバック。
- **collect_row_limit** (*int | None*) -

    Spark DataFrame のアクションが収集できる行数の上限。
- **enable_row_cap** (*bool*) -

    有効にすると、Spark DataFrame から収集される行に対するクライアント側の制限を適用します。
- **enable_progress** (*bool*) -

    Spark の進捗出力を表示するかどうかを制御します。
- **enable_cell_tags** (*bool*) -

    セル相関タグを Spark リクエストに添付するかどうかを制御します。
- **session_tags** (*Sequence[str]*) -

    Spark セッションに添付する追加のタグ。
- **max_retries** (*int | None*) -

    リトライ試行回数の上限。
- **force_rebuild** (*bool*) -

    true の場合、コンピュートクラスタの再構築を強制します。
- **target** (*str | None*) -

    明示的に指定された gRPC ターゲットエンドポイント。
- **insecure** (*bool | None*) -

    安全でない平文の gRPC チャネルを使用するかどうか。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    追加の gRPC チャネルオプション。`(name, value)` のペアとして指定します。
- **root_certificates** (*bytes | None*) -

    TLS の検証に使用する PEM エンコードされたルート証明書。
- **user_id** (*str | None*) -

    組織メンバーのユーザー ID。
- **session_id** (*str | None*) -

    Spark Connect セッションのセッション識別子。
- **params** (*Mapping[str, str] | None*) -

    Spark Connect チャネルに適用される追加パラメータ。
- **frame_output** (*Callable[[Any], dict[str, Any]] | None*) -

    Spark DataFrame の結果を dict に変換するオプションのコールバック。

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

*SparkSession*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [spark] extra: pip install "zilliz-sdk[spark]"
    spark = client.spark.connect(
        executor_cu=2,
        executor_count=2,
    )
    spark.read.parquet("volume://incoming/docs.parquet").show()
```
