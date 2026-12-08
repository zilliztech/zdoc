---
title: "Connect() | C++"
slug: /cpp/cpp/Client-Connect
sidebar_label: "Connect()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定された接続パラメーターを使用して、クライアントと Milvus サーバー間の接続を確立します。 | C++"
type: docx
token: TuY9d4LfuoEptYxb25HcXmqcncb
sidebar_position: 2
keywords: 
  - ハイブリッド検索
  - 語彙検索
  - 最近傍検索
  - Agentic RAG
  - zilliz
  - zilliz cloud
  - cloud
  - Connect()
  - cppv30
displayed_sidebar: cppSidebar

---

# Connect()

この操作は、指定された接続パラメーターを使用して、クライアントと Milvus サーバー間の接続を確立します。

```cpp
Status Connect(const ConnectParam& connect_param)
```

**パラメーター:**

- **connect_param** (*const ConnectParam&*)

    サーバー URI、認証情報、および接続オプションを格納する接続パラメーターです。以下の `### ConnectParam` セクションを参照してください。

## リクエスト構文\{#request-syntax}

```cpp
auto status = client->Connect(connect_param);
```

**リクエストメソッド:**

該当しません。この操作は `ConnectParam` を直接受け取るため、リクエストビルダーメソッドはありません。

**戻り値:**

*[Status](./Client-Status)*

接続が正常に確立されたかどうかを示す [Status](./Client-Status) を返します。

### ConnectParam\{#connectparam}

このクラスには、`Connect()` に渡される接続パラメーターが保持されます。コンストラクターのオーバーロードを使用してすばやく設定した後、`With*()` メソッドをチェーンして、TLS、keepalive、タイムアウトなどの詳細設定を構成します。

```cpp
// Default constructor
ConnectParam();

// Recommended: URI only (no authentication)
explicit ConnectParam(const std::string& uri);

// Recommended: URI + token
ConnectParam(const std::string& uri, const std::string& token);

// Deprecated: host/port constructors (replaced by URI-based constructors above)
ConnectParam(std::string host, uint16_t port);
ConnectParam(std::string host, uint16_t port, const std::string& token);
ConnectParam(std::string host, uint16_t port, std::string username, std::string password);
```

**パラメーター:**

- **uri** (*const std::string&*)

    サーバーエンドポイントを設定します。ローカルの Milvus では `http://host:port`、または Zilliz Cloud のエンドポイント URL を受け付けます。

- **token** (*const std::string&*)

    認証ヘッダーの値を設定します。セルフホストインスタンスでは `"username:password"`、または Zilliz Cloud API キーを使用します。

- **host** (*std::string*)

    Milvus プロキシの IP アドレスまたはホスト名を設定します。*非推奨です。代わりに* `uri` *を使用してください*。

- **port** (*uint16_t*)

    Milvus プロキシのポートを設定します。*非推奨です。代わりに* `uri` *を使用してください*。

- **username** (*std::string*)

    認証用のユーザー名を設定します。*非推奨です。代わりに* `token` *を使用してください*。

- **password** (*std::string*)

    認証用のパスワードを設定します。*非推奨です。代わりに* `token` *を使用してください*。

**メソッド:**

- `WithUri(const std::string& uri)`

    サーバー URI を設定します。コンストラクターで指定した値を上書きします。デフォルト: `"http://localhost:19530"`。

- `SetUri(const std::string& uri)`

    サーバー URI を設定します。

- `WithToken(const std::string& token)`

    認証トークンを設定します。これを呼び出すと、`WithAuthorizations()` で以前に設定された username/password がリセットされます。

- `SetToken(const std::string& token)`

    認証トークンを設定します。

- `WithAuthorizations(std::string username, std::string password)`

    認証用のユーザー名とパスワードを設定します。これを呼び出すと、`WithToken()` で以前に設定されたトークンがリセットされます。

- `SetAuthorizations(std::string username, std::string password)`

    認証用のユーザー名とパスワードを設定します。

- `WithConnectTimeout(uint64_t connect_timeout_ms)`

    gRPC チャネルが `READY` 状態に到達するまで待機するタイムアウト時間（ミリ秒）です。デフォルト: `10000`。

- `SetConnectTimeout(uint64_t connect_timeout_ms)`

    gRPC チャネルが `READY` 状態に到達するまで待機するタイムアウト時間（ミリ秒）です。

- `WithKeepaliveTimeMs(uint64_t keepalive_time_ms)`

    keepalive ping の間隔（ミリ秒）です。デフォルト: `10000`。

- `SetKeepaliveTimeMs(uint64_t keepalive_time_ms)`

    keepalive ping の間隔（ミリ秒）です。

- `WithKeepaliveTimeoutMs(uint64_t keepalive_timeout_ms)`

    接続を閉じる前に、keepalive ping の確認応答を待機するタイムアウト時間（ミリ秒）です。デフォルト: `5000`。

- `SetKeepaliveTimeoutMs(uint64_t keepalive_timeout_ms)`

    接続を閉じる前に、keepalive ping の確認応答を待機するタイムアウト時間（ミリ秒）です。

- `WithKeepaliveWithoutCalls(bool keepalive_without_calls)`

    `true` の場合、アクティブな RPC がないときでも keepalive ping を送信します。デフォルト: `true`。

- `SetKeepaliveWithoutCalls(bool keepalive_without_calls)`

    `true` の場合、アクティブな RPC がないときでも keepalive ping を送信します。

- `Compression() const`

    接続で送信される gRPC メッセージの圧縮方式を返します。デフォルトは `GrpcCompression::NONE` です。

- `SetCompression(GrpcCompression compression)`

    接続で送信される gRPC メッセージの圧縮方式を設定します。

- `WithCompression(GrpcCompression compression)`

    この接続で送信される gRPC メッセージの圧縮方式を選択します。

- `WithRpcDeadlineMs(uint64_t rpc_deadline_ms)`

    1 回の RPC 呼び出しに許可される最大時間（ミリ秒）です。値が `0` の場合、期限は適用されません。デフォルト: `0`。

- `SetRpcDeadlineMs(uint64_t rpc_deadline_ms)`

    1 回の RPC 呼び出しに許可される最大時間（ミリ秒）です。

- `WithTls()`

    証明書を検証せずに TLS 暗号化を有効にします。

- `EnableTls()`

    証明書を検証せずに TLS 暗号化を有効にします。

- `WithTls(const std::string& server_name, const std::string& ca_cert)`

    指定された CA 証明書ファイルのパスを使用して、サーバー証明書を検証する TLS を有効にします。

- `EnableTls(const std::string& server_name, const std::string& ca_cert)`

    指定された CA 証明書ファイルのパスを使用して、サーバー証明書を検証する TLS を有効にします。

- `WithTls(const std::string& server_name, const std::string& cert, const std::string& key, const std::string& ca_cert)`

    相互 TLS（mTLS）を有効にします。クライアント証明書ファイル、クライアントキーファイル、および CA 証明書ファイルのパスを指定します。

- `EnableTls(const std::string& server_name, const std::string& cert, const std::string& key, const std::string& ca_cert)`

    相互 TLS（mTLS）を有効にします。クライアント証明書ファイル、クライアントキーファイル、および CA 証明書ファイルのパスを指定します。

- `DisableTls()`

    TLS 暗号化を無効にします。

- `WithDbName(const std::string& db_name)`

    接続後に使用するデフォルトのデータベースを設定します。空の場合は、サーバーのデフォルトデータベースが選択されます。

- `SetDbName(const std::string& db_name)`

    接続後に使用するデフォルトのデータベースを設定します。空の場合は、サーバーのデフォルトデータベースが選択されます。

- `WithTelemetryConfig(const TelemetryConfig& config)`

    クライアントのテレメトリー設定を設定します。

- `SetTelemetryConfig(const TelemetryConfig& config)`

    クライアントのテレメトリー設定を設定します。

#### GrpcCompression\{#grpccompression}

この列挙型は、接続で送信される gRPC メッセージに適用される圧縮方式を選択します。

```cpp
enum class GrpcCompression : uint8_t {
    NONE,
    GZIP,
};
```

**定数:**

- **NONE** (0)

    送信される gRPC メッセージに圧縮は適用されません。これがデフォルトです。

- **GZIP** (1)

    送信される gRPC メッセージは GZIP で圧縮されます。

#### TelemetryConfig\{#telemetryconfig}

TelemetryConfig のメンバー:

**パラメーター:**

- **enabled** (*bool*)

    テレメトリーの報告が有効かどうかです。デフォルト: `true`。

- **heartbeat_interval_ms** (*uint64_t*)

    ハートビート間の間隔（ミリ秒）です。これはメトリクスのウィンドウでもあります。各ハートビートには、前回のハートビート以降の操作が含まれます。コーディネーターは、最新のウィンドウの 1 つ前のウィンドウからテレメトリークエリに応答するため、呼び出し元が読み取る内容は 1 ～ 2 間隔前のものになります。デフォルト: `10000`。

- **sampling_rate** (*double*)

    記録された操作のサンプリングレート（0.0～1.0）です。デフォルト: `1.0`。

- **error_max_count** (*size_t*)

    保持される記録済みエラーの最大数です。デフォルト: `100`。

- **client_id** (*std::string*)

    省略可能な安定した識別子です。空の場合は、ランダムな UUID が使用されます。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

URI とトークン認証情報を使用して Milvus サーバーに接続し、返されたステータスを確認します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
