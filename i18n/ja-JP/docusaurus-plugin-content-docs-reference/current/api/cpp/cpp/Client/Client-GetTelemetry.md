---
title: "GetTelemetry() | C++"
slug: /cpp/cpp/Client-GetTelemetry
sidebar_label: "GetTelemetry()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、診断およびカスタムコマンドハンドラー用のテレメトリマネージャーを返します。 | C++"
type: docx
token: UxoUdxGonoInL0xixsdcRHNwnll
sidebar_position: 14
keywords: 
  - Zilliz Cloud
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - GetTelemetry()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetTelemetry()

この操作は、診断およびカスタムコマンドハンドラー用のテレメトリマネージャーを返します。

```cpp
ClientTelemetryManagerPtr GetTelemetry() const
```

## リクエスト構文\{#request-syntax}

```cpp
auto telemetry = client->GetTelemetry();
```

**リクエストメソッド:**

該当しません。この操作にはリクエストオブジェクトがありません。

**戻り値:**

*ClientTelemetryManagerPtr*

接続されたクライアントの `std::shared_ptr<ClientTelemetryManager>` を返します。テレメトリが利用できない場合は `nullptr` を返します。

### ClientTelemetryManager\{#clienttelemetrymanager}

テレメトリマネージャーは、クライアントのメトリクスとハートビートを報告し、サーバーからプッシュされたコマンドを処理します。

**メソッド:**

- `void AttachChannel(const std::shared_ptr<grpc::Channel>& channel, const std::string& username, const std::string& database, const std::string& uri, const std::string& sdk_version, const std::string& connection_scope = "")`

    マネージャーを接続にアタッチします。接続スコープの識別情報により、マネージャーは再接続をまたいで再利用できます。

- `void Start()`

    ハートビート/metrics ワーカースレッドを開始します。

- `void Stop()`

    ハートビート/metrics ワーカースレッドを停止します。

- `bool IsReady() const`

    マネージャーがチャネルにアタッチされ、開始されているかどうかを示します。

- `bool IsSupported() const`

    接続されたサーバーがテレメトリのサポートを報告するかどうかを示します。

- `const std::string& ClientId() const`

    ハートビートと診断で使用されるクライアント ID を返します。

- `std::string ConfigHash() const`

    有効なテレメトリ設定のハッシュを返します。このハッシュは、フェイルオーバーをまたいでも安定しています。

- `int64_t LastCommandTimestamp() const`

    最後に処理されたコマンドのタイムスタンプを返します。コマンドが処理されていない場合は 0 を返します。

- `TelemetryConfig Config() const`

    現在有効なテレメトリ設定を返します。

- `bool MatchesConnection(const TelemetryConfig& config, const std::string& connection_scope) const`

    ユーザーが指定したテレメトリ設定を変更せずに、再接続でこのマネージャーを再利用できるかどうかを示します。

- `std::string LastHeartbeatError() const`

    最後のハートビート RPC のエラーメッセージを返します。失敗がない場合は空です。

- `void RegisterCommandHandler(const std::string& command_type, CommandHandler handler)`

    サーバーからプッシュされるカスタムコマンドタイプのハンドラーを登録します。ハンドラーは `TelemetryCommand` を指定して呼び出され、`TelemetryCommandReply` を返します。

- `void RecordOperation(const std::string& operation, const google::protobuf::Message& request, std::chrono::steady_clock::time_point started, bool success, const std::string& error_message, const std::string& request_id = "")`

    現在のメトリクスウィンドウの操作を 1 件記録し、リクエストメッセージから対象のコレクションを特定します。

- `void RecordOperation(const std::string& operation, const std::string& collection, std::chrono::steady_clock::time_point started, bool success, const std::string& error_message, const std::string& request_id = "")`

    明示的に指定されたコレクションについて、現在のメトリクスウィンドウの操作を 1 件記録します。

- `std::vector<TelemetryError> RecentErrors(size_t max_count = 100) const`

    直近に記録されたエラーを古い順に返します。各エントリは、以下のメンバーを持つ `TelemetryError` です。

    - **timestamp** (*int64_t*)

        エラーが発生したタイムスタンプです。

    - **operation** (*std::string*)

        エラーを発生させた操作の名前です。

    - **error_message** (*std::string*)

        エラーメッセージです。

    - **コレクション** (*std::string*)

        対象のコレクションです。該当しない場合は空です。

    - **request_id** (*std::string*)

        失敗した呼び出しのクライアントリクエスト ID です。利用できない場合は空です。

- `std::vector<TelemetrySnapshot> MetricsSnapshots() const`

    現在の設定ウィンドウで利用可能なテレメトリウィンドウを返します。各エントリは、以下のメンバーを持つ `TelemetrySnapshot` です。

    - **timestamp** (*int64_t*)

        ウィンドウの開始タイムスタンプです。

    - **end_time** (*int64_t*)

        ウィンドウの終了タイムスタンプです。

    - **metrics** (*std::ベクトル&lt;TelemetryOperationMetrics&gt;*)

        このウィンドウ内の操作ごとのメトリクスです。各エントリは、以下のメンバーを持つ `TelemetryOperationMetrics` です。

        - **operation** (*std::string*)

            たとえば `Insert` や `Search` などの操作名です。

        - **global** (*TelemetryMetric*)

            すべてのコレクションにわたって集計されたメトリクスです。`TelemetryMetric` のメンバーは以下のとおりです。

            - **request_count** (*int64_t*)

                発行された RPC 試行の回数です。

            - **success_count** (*int64_t*)

                成功した RPC 試行の回数です。

            - **error_count** (*int64_t*)

                失敗した RPC 試行の回数です。

            - **avg_latency_ms** (*double*)

                ミリ秒単位の平均レイテンシです。

            - **p99_latency_ms** (*double*)

                ミリ秒単位の P99 レイテンシです。

            - **max_latency_ms** (*double*)

                ミリ秒単位の最大レイテンシです。

        - **collection_metrics** (*std::unordered_map&lt;std::string, TelemetryMetric>*)

            コレクション名ごとに集計されたメトリクスです。各値は、上記のメンバーを持つ `TelemetryMetric` です。

- `std::vector<TelemetryCommandReply> PendingCommandReplies() const`

    まだサーバーに返されていないコマンド応答を返します。各エントリは、以下のメンバーを持つ `TelemetryCommandReply` です。

    - **command_id** (*std::string*)

        応答対象のコマンドの識別子です。

    - **success** (*bool*)

        コマンドが正常に処理されたかどうかを示します。

    - **error_message** (*std::string*)

        コマンドが失敗したときのエラーメッセージです。

    - **payload** (*std::string*)

        JSON 文字列としての応答ペイロードです。

- `void ProcessCommands(const std::vector<TelemetryCommand>& commands)`

    サーバーからプッシュされたコマンドを処理し、応答を生成します。各 `TelemetryCommand` のメンバーは以下のとおりです。

    - **command_id** (*std::string*)

        一意のコマンド識別子です。

    - **command_type** (*std::string*)

        たとえば `push_config` や `get_config` などのコマンドタイプです。

    - **payload** (*std::string*)

        JSON 文字列としてのコマンドペイロードです。

    - **create_time** (*int64_t*)

        コマンドの作成タイムスタンプです。

    - **persistent** (*bool*)

        クライアントが再接続してもコマンドを維持する必要があるかどうかを示します。

    - **target_scope** (*std::string*)

        たとえば `config` や `collections` など、コマンドの対象となるスコープです。

- `static std::string CalculateConfigHash(const std::vector<TelemetryCommand>& commands)`

    指定されたコマンドからサーバーが導出する設定ハッシュを計算します。

**エラー処理:**

接続されたクライアントでテレメトリを利用できない場合、`nullptr` を返します。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"

milvus::TelemetryCommandReply HandlePing(const milvus::TelemetryCommand&) {
    return milvus::TelemetryCommandReply{};
}

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto telemetry = client->GetTelemetry();
if (telemetry) {
    telemetry->RegisterCommandHandler("ping", HandlePing);
}
```
