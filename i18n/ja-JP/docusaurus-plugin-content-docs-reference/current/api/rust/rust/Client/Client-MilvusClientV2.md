---
title: "MilvusClientV2 | Rust"
slug: /rust/rust/Client-MilvusClientV2
sidebar_label: "MilvusClientV2"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**ClientV2** インスタンスは、特定の Milvus インスタンスに接続し、request/response-based の Milvus API を公開する Rust クライアントを表します。 | Rust"
type: origin
token: shared-Client-MilvusClientV2
displayed_sidebar: rustSidebar

---

# MilvusClientV2

**ClientV2** インスタンスは、特定の Milvus インスタンスに接続し、request/response-based の Milvus API を公開する Rust クライアントを表します。

クライアントとそのエントリポイントは、prelude を使用してインポートします：

```rust
use milvus::v2::prelude::*;
```

prelude は、`ClientV2`、`ConnectConfig`、`ClientTelemetry`、`MilvusClientV2Session`、およびすべての公開リクエスト、レスポンス、型オブジェクトを再エクスポートします。

## コンストラクター\{#constructor}

```rust
pub async fn new(config: &ConnectConfig) -> Result<Self>
```

`ClientV2` を作成し、指定された [`ConnectConfig`](./Client-ConnectConfig) を使用して接続します。この呼び出しは、Milvus サーバーが準備完了になるまで最大 `connect_timeout` 待機し、サーバーに到達できない場合や構成が無効な場合（たとえば、対応するキーのないクライアント証明書）に `Error` で失敗します。

```rust
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;
```

## ランタイム設定\{#runtime-configuration}

- `pub fn set_rpc_deadline(&self, timeout: Duration)`

    各 RPC 試行に個別に適用されるタイムアウトを設定します。

- `pub fn set_retry_param(&self, retry: RetryConfig)`

    後続の RPC 呼び出しで使用される再試行ポリシーを置き換えます。

- `pub fn telemetry(&self) -> ClientTelemetry`

    共有クライアント側テレメトリーマネージャーを返します。[ClientTelemetry](#clienttelemetry) を参照してください。

- `pub fn session(&self, cluster_id: impl Into<String>) -> Result<MilvusClientV2Session>`

    **Zilliz Cloud 専用。** 指定されたクラスター識別子にバインドされたクラスタースコープのセッションビューを作成します。[MilvusClientV2Session](#milvusclientv2session) を参照してください。

- `pub async fn use_database(&self, database: impl Into<String>) -> Result<()>`

    このクライアントとそのクローンで後続の操作に使用するデータベースを選択します。[UseDatabase](./Database-use_database) を参照してください。

- `pub fn current_database(&self) -> String`

    このクライアントによって現在選択されているデータベースを返します。

- `pub fn sdk_version(&self) -> &'static str`

    コンパイル時の Rust SDK パッケージバージョンを返します。[SDKVersion](./Management-sdk_version) を参照してください。

## ClientTelemetry\{#clienttelemetry}

ハートビートを介して操作メトリクスとエラーを Milvus サーバーに報告し、サーバーからプッシュされたコマンドを実行する、共有クライアント側テレメトリーマネージャーです。

`ClientTelemetry` は [ClientV2](./Client-MilvusClientV2) によって所有され、`ClientV2::telemetry()` を介して取得します：

```rust
let telemetry = client.telemetry();
```

このマネージャーは、[TelemetryConfig](./Client-TelemetryConfig) でテレメトリーが無効になっている場合を除き、クライアントの接続時にハートビートタスクを開始します。`with_client_request_id` を使用して、future の gRPC メタデータにリクエスト ID を付加します：

```rust
let request_id = new_client_request_id();
let resp = with_client_request_id(request_id, async {
    client.search(search_request).await
}).await?;
```

`with_client_request_id` と `new_client_request_id` は、呼び出し元が提供するリクエスト ID を future の gRPC メタデータに付加するために使用する自由関数です：

- `pub async fn with_client_request_id<F>(request_id: impl Into<String>, future: F) -> F::Output`

    呼び出し元が提供する `client_request_id` を指定して future を実行します。ID は、0 以外の 32 文字の小文字 OpenTelemetry TraceID である必要があります。不正な値は、gRPC メタデータとテレメトリーのエラー相関から除外されます。

- `pub fn new_client_request_id() -> String`

    0 以外の小文字 32 文字の OpenTelemetry TraceID を生成します。

**パラメーター：**

`ClientTelemetry` は直接構築されません。接続構成の [TelemetryConfig](./Client-TelemetryConfig) から `ClientV2` によって内部的に作成されます。

**メソッド：**

- `pub fn client_id(&self) -> &str`

    ハートビートで送信される安定したランタイムクライアント識別子を返します。

- `pub fn config(&self) -> TelemetryConfig`

    現在有効なテレメトリー構成を返します。

- `pub fn is_supported(&self) -> bool`

    サーバーが現在、テレメトリーを未実装として拒否することが知られていないかどうかを報告します。

- `pub fn last_heartbeat_error(&self) -> Option<String>`

    最新のベストエフォートのハートビート失敗を返します。

- `pub fn recent_errors(&self, max_count: usize) -> Vec<TelemetryErrorInfo>`

    最近の操作エラーを新しい順に返します。各エントリは、次のメンバーを持つ `TelemetryErrorInfo` です：

    - **timestamp** (*i64*)

        Unix タイムスタンプ（ミリ秒）。

    - **operation** (*String*)

        正規の操作名。

    - **error_message** (*String*)

        エラーテキスト。

    - **コレクション** (*String*)

        呼び出しに関連付けられたコレクション。呼び出しがコレクションに関連付けられていない場合は空です。

    - **request_id** (*String*)

        呼び出しに関連付けられた有効な OpenTelemetry TraceID。存在しない場合は空です。

- `pub fn snapshots(&self) -> Vec<TelemetrySnapshot>`

    保持されているメトリクススナップショットを時系列順に返します。各エントリは、次のメンバーを持つ `TelemetrySnapshot` です：

    - **timestamp** (*i64*)

        開始時刻（両端を含む）を Unix ミリ秒で表します。

    - **end_time** (*i64*)

        終了時刻（両端を含む）を Unix ミリ秒で表します。

    - **metrics** (*Vec&lt;TelemetryOperationMetrics&gt;*)

        ウィンドウ内でキャプチャされた操作メトリクス。各エントリは、次のメンバーを持つ `TelemetryOperationMetrics` です：

        - **operation** (*String*)

            正規の操作名。

        - **global** (*TelemetryMetrics*)

            操作のグローバルメトリクス。次のメンバーを持つ `TelemetryMetrics` 値です：

            - **request_count** (*i64*)

                完了した論理呼び出しの数。

            - **success_count** (*i64*)

                成功した論理呼び出しの数。

            - **error_count** (*i64*)

                失敗した論理呼び出しの数。

            - **avg_latency_ms** (*f64*)

                エンドツーエンドの平均レイテンシー（ミリ秒）。

            - **p99_latency_ms** (*f64*)

                P99 エンドツーエンドレイテンシー（ミリ秒）。

            - **max_latency_ms** (*f64*)

                エンドツーエンドの最大レイテンシー（ミリ秒）。

        - **コレクション** (*BTreeMap&lt;String, TelemetryMetrics&gt;*)

            コレクション名をキーとするオプションのコレクション単位のメトリクス。各値は上記の `TelemetryMetrics` です。

- `pub fn register_command_handler<F>(&self, command_type: impl Into<String>, handler: F)`

    カスタムコマンドハンドラーを登録または置き換えます。ここで、`F: Fn(&ClientTelemetryCommand) -> ClientTelemetryCommandReply + Send + Sync + 'static` です。ハンドラーは、一致する `command_type` のサーバーコマンドに対して呼び出され、成功または失敗を確認する応答を返します。

    `ClientTelemetryCommand` は次のメンバーを持ちます：

    - **command_id** (*String*)

        サーバーによって割り当てられたコマンド識別子。

    - **command_type** (*String*)

        自由形式のコマンドタイプ。

    - **payload** (*Vec&lt;u8&gt;*)

        生の JSON ペイロード。

    - **create_time** (*i64*)

        サーバー作成タイムスタンプ（Unix ミリ秒）。

    - **persistent** (*bool*)

        コマンドが永続構成かどうか。

    - **target_scope** (*String*)

        サーバーによって計算されたターゲットスコープ。

    ハンドラーは、次のメンバーを持つ `ClientTelemetryCommandReply` を返します：

    - **command_id** (*String*)

        応答対象のコマンド識別子。

    - **success** (*bool*)

        処理が成功したかどうか。

    - **error_message** (*String*)

        処理に失敗したときのエラーテキスト。

    - **payload** (*Vec&lt;u8&gt;*)

        生の JSON 応答ペイロード。

## MilvusClientV2Session\{#milvusclientv2session}

**Zilliz Cloud 専用。**

DQL サーフェスのみを公開する、[ClientV2](./Client-MilvusClientV2) のクラスタースコープビューです。

[`ClientV2::session`](./Client-MilvusClientV2) を介して作成されるセッションは、親クライアントのチャネル、選択されたデータベース、RPC 設定、キャッシュを共有し、すべての DQL リクエストをターゲットのグローバルクラスター識別子にルーティングします。スキーマ、DML、管理操作は公開しません。セッションを閉じると、セッションは閉じたものとしてマークされ、セッションのどのクローンが使用されていても、後続のすべての呼び出しが失敗します。

```rust
let session = client.session("my-cluster-id")?;
```

`cluster_id` が空の場合、`ClientV2::session` は `Error` を返します。

**パラメーター：**

| パラメーター | 型 | 説明 |
| --- | --- | --- |
| `cluster_id` | `String` | すべてのリクエストのルーティング先となるターゲットのグローバルクラスター識別子。グローバルクラスター接続は、リクエストを処理するメンバークラスターを選択します。通常のサーバーは、クラスタールーティングをサポートしていない場合、このパラメーターを無視します。 |

**メソッド：**

- `pub fn cluster_id(&self) -> &str`

    ターゲットクラスター識別子を返します。

- `pub async fn search(&self, request: SearchRequest) -> Result<SearchResponse>`

    ターゲットクラスター内のベクトルフィールドを検索します。

- `pub async fn hybrid_search(&self, request: HybridSearchRequest) -> Result<SearchResponse>`

    ターゲットクラスター内で、再ランキング戦略と組み合わせた複数のベクトル検索を実行します。

- `pub async fn query(&self, request: QueryRequest) -> Result<QueryResponse>`

    ターゲットクラスター内のエンティティをクエリします。

- `pub async fn get(&self, request: GetRequest) -> Result<GetResponse>`

    ターゲットクラスター内のエンティティを主キー値で取得します。

- `pub async fn query_iterator(&self, request: QueryIteratorRequest) -> Result<QueryIterator>`

    ターゲットクラスターにバインドされたクエリイテレーターを作成します。セッションを閉じると、このイテレーターの後続ページも停止します。

- `pub async fn search_iterator(&self, request: SearchIteratorRequest) -> Result<SearchIterator>`

    ターゲットクラスターにバインドされた検索イテレーターを作成します。セッションを閉じると、このイテレーターの後続ページも停止します。

- `pub fn close(&self)`

    親クライアントを切断せずに、このセッションビューを閉じます。閉じる前に作成されたクローンでの呼び出しを含め、このセッションに対する後続のすべての呼び出しはエラーで失敗します。

## メソッドインデックス\{#method-index}

操作は次のカテゴリにグループ化されています。カテゴリページをクリックすると、各操作のリクエストフィールドと例を確認できます。

- **クライアント** — 接続とランタイム設定。
- [**データベース**](./Database-create_database) — データベースのライフサイクルと選択：`use_database`、`current_database`、`create_database`、`drop_database`、`list_databases`、`describe_database`、`alter_database_properties`、`drop_database_properties`。
- **コレクション** — コレクションのライフサイクルとスキーマ：`create_collection`、`has_collection`、`describe_collection`、`list_collections`、`batch_describe_collections`、`get_collection_stats`、`drop_collection`、`load_collection`、`refresh_load`、`release_collection`、`get_load_state`、`truncate_collection`、`rename_collection`、`describe_replicas`、`alter_collection_properties`、`drop_collection_properties`、`alter_collection_field_properties`、`drop_collection_field_properties`、`add_collection_field`、`add_collection_struct_field`、`drop_collection_field`、`add_collection_function`、`alter_collection_function`、`drop_collection_function`、`add_function_field`、`drop_function_field`。
- [**ベクトル**](./Vector-insert) — DML と DQL：`insert`、`upsert`、`delete`、`query`、`get`、`search`、`hybrid_search`、`query_iterator`、`search_iterator`。
- **パーティション** — パーティションのライフサイクル：`create_partition`、`drop_partition`、`has_partition`、`list_partitions`、`load_partitions`、`release_partitions`、`get_partition_stats`。
- **インデックス** — インデックス管理：`create_index`、`describe_index`、`drop_index`、`list_indexes`、`alter_index_properties`、`drop_index_properties`。
- [**認証**](./Authentication-create_user) — ユーザー、ロール、権限、権限グループ、行レベルセキュリティ。
- ResourceGroup — リソースグループのライフサイクル、ノードとレプリカの転送。
- [**スナップショット**](./Snapshots-create_snapshot) — スナップショットのバックアップ、復元、固定。
- [**管理**](./Management-check_health) — メンテナンス、Compaction、セグメント、実行中のリクエスト、サーバーバージョン、ヘルス。
- **CDC** — 変更データキャプチャレプリケーション：`update_replicate_configuration`、`get_replicate_configuration`、`get_replicate_info`、`dump_messages`。
- **エイリアス** — コレクションエイリアス：`create_alias`、`drop_alias`、`alter_alias`、`describe_alias`、`list_aliases`。

## 例\{#example}

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let schema = CollectionSchema::new()
    .add_field(
        FieldSchema::new()
            .name("id")
            .data_type(DataType::Int64)
            .primary_key(true),
    )
    .add_field(
        FieldSchema::new()
            .name("vector")
            .data_type(DataType::FloatVector)
            .dimension(4),
    );
let request = CreateCollectionRequest::builder()
    .collection_name("books")
    .schema(schema)
    .build()?;
client.create_collection(request).await?;
```
