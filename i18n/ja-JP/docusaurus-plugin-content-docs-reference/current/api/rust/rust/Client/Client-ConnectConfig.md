---
title: "ConnectConfig | Rust"
slug: /rust/rust/Client-ConnectConfig
sidebar_label: "ConnectConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ClientV2 の作成に使用する接続設定です。 | Rust"
type: origin
token: shared-Client-ConnectConfig
displayed_sidebar: rustSidebar

---

# ConnectConfig

[ClientV2](./Client-MilvusClientV2) の作成に使用する接続設定です。

```rust
use milvus::v2::ConnectConfig;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN")
    .database("books");
```

<NextChannel action="include">

gRPC メッセージサイズの上限は、Java および C++ SDK と同様にメッセージあたり 2 GB（`i32::MAX`）に固定されており、構成は変更できません。そのため、受信パスでは 1 つのレスポンスに対して最大 2 GB のバッファリングと解凍を行うので、サーバーからの大きな応答によってクライアントのメモリ使用量が増加する可能性があります。メモリが懸念される場合は、サーバー側で結果のサイズを制限するかフィルタリングしてください。

</NextChannel>

## 構築\{#construction}

- `ConnectConfig::new() -> ConnectConfig`

    SDK のデフォルトで初期化された値を生成します。

**パラメーター:**

<NextChannel action="exclude">

| パラメーター | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `uri` | `String` | `"http://localhost:19530"` | Milvus サーバーの URI です。たとえば `http://localhost:19530` です。 |
| `token` | `Option<String>` | `None` | `username:password` 形式のアクセストークンです。gRPC の `authorization` メタデータとして送信される前に base64 エンコードされます。明示的に設定されたトークンは、`username` および `password` より優先されます。 |
| `username` | `Option<String>` | `None` | `password` と組み合わせて認証情報を構成するユーザー名です。 |
| `password` | `Option<String>` | `None` | `username` と組み合わせて認証情報を構成するパスワードです。 |
| `tls_server_name` | `Option<String>` | `None` | Milvus サーバーの TLS 証明書の検証に使用する DNS 名を上書きします。 |
| `secure` | `bool` | `false` | URI スキームが `http://` の場合や省略されている場合でも、接続を TLS にアップグレードするかどうかです。 |
| `ca_certificate` | `Option<String>` | `None` | PEM エンコードされたカスタム CA 証明書ファイルのパスです。 |
| `client_certificate` | `Option<String>` | `None` | 相互 TLS に使用する PEM エンコードされたクライアント証明書ファイルのパスです。 |
| `client_key` | `Option<String>` | `None` | 相互 TLS に使用する PEM エンコードされたクライアント秘密鍵ファイルのパスです。 |
| `connect_timeout` | `Duration` | `10s` | `ClientV2::new` が Milvus の準備完了を待つ最大時間です。 |
| `rpc_timeout` | `Duration` | `Duration::ZERO` | 各 RPC 試行に適用されるタイムアウトです。`ZERO` にするとタイムアウトが無効になります。 |
| `keepalive_time` | `Duration` | `10s` | サーバーに送信する HTTP/2 keep-alive プローブ間の時間です。 |
| `keepalive_timeout` | `Duration` | `5s` | サーバーが keep-alive プローブに応答するためのタイムアウトです。 |
| `keepalive_while_idle` | `bool` | `true` | 接続がアイドル状態のときに keep-alive プローブを送信するかどうかです。 |
| `database` | `String` | `""` | 接続時に選択するデータベースです。空の場合は `default` データベースが使用されます。 |
| `retry` | `RetryConfig` | `RetryConfig::new()` | V2 RPC 呼び出しに適用される再試行ポリシーです。詳細は、[RetryConfig](./Client-RetryConfig) を参照してください。 |
| `telemetry` | `TelemetryConfig` | `TelemetryConfig::new()` | クライアント側のテレメトリー設定です。詳細は、[TelemetryConfig](./Client-TelemetryConfig) を参照してください。 |

</NextChannel>

<NextChannel action="include">

| パラメーター | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `uri` | `String` | `"http://localhost:19530"` | Milvus サーバーの URI です。たとえば `http://localhost:19530` です。 |
| `token` | `Option<String>` | `None` | `username:password` 形式のアクセストークンです。gRPC の `authorization` メタデータとして送信される前に base64 エンコードされます。明示的に設定されたトークンは、`username` および `password` より優先されます。 |
| `username` | `Option<String>` | `None` | `password` と組み合わせて認証情報を構成するユーザー名です。 |
| `password` | `Option<String>` | `None` | `username` と組み合わせて認証情報を構成するパスワードです。 |
| `tls_server_name` | `Option<String>` | `None` | Milvus サーバーの TLS 証明書の検証に使用する DNS 名を上書きします。 |
| `secure` | `bool` | `false` | URI スキームが `http://` の場合や省略されている場合でも、接続を TLS にアップグレードするかどうかです。 |
| `ca_certificate` | `Option<String>` | `None` | PEM エンコードされたカスタム CA 証明書ファイルのパスです。 |
| `client_certificate` | `Option<String>` | `None` | 相互 TLS に使用する PEM エンコードされたクライアント証明書ファイルのパスです。 |
| `client_key` | `Option<String>` | `None` | 相互 TLS に使用する PEM エンコードされたクライアント秘密鍵ファイルのパスです。 |
| `connect_timeout` | `Duration` | `10s` | `ClientV2::new` が Milvus の準備完了を待つ最大時間です。 |
| `rpc_timeout` | `Duration` | `Duration::ZERO` | 各 RPC 試行に適用されるタイムアウトです。`ZERO` にするとタイムアウトが無効になります。 |
| `keepalive_time` | `Duration` | `10s` | サーバーに送信する HTTP/2 keep-alive プローブ間の時間です。 |
| `keepalive_timeout` | `Duration` | `5s` | サーバーが keep-alive プローブに応答するためのタイムアウトです。 |
| `keepalive_while_idle` | `bool` | `true` | 接続がアイドル状態のときに keep-alive プローブを送信するかどうかです。 |
| `zstd_compression` | `bool` | `false` | 送受信する gRPC メッセージの zstd 圧縮を有効にするかどうかです。 |
| `database` | `String` | `""` | 接続時に選択するデータベースです。空の場合は `default` データベースが使用されます。 |
| `retry` | `RetryConfig` | `RetryConfig::new()` | V2 RPC 呼び出しに適用される再試行ポリシーです。詳細は、[RetryConfig](./Client-RetryConfig) を参照してください。 |
| `telemetry` | `TelemetryConfig` | `TelemetryConfig::new()` | クライアント側のテレメトリー設定です。詳細は、[TelemetryConfig](./Client-TelemetryConfig) を参照してください。 |

</NextChannel>

**メソッド:**

各フィールドには、所有権を消費するセッター、可変セッター、ゲッターがあります。

<NextChannel action="exclude">

- `uri(mut self, uri: impl Into<String>) -> Self` — サーバー URI を設定します。`set_uri(&mut self, uri)` および `get_uri() -> &str` も使用できます。
- `token(mut self, token: impl Into<String>) -> Self` — アクセストークンを設定します。`set_token(&mut self, token)` および `get_token() -> &Option<String>` も使用できます。
- `username(mut self, username: impl Into<String>) -> Self` — 認証用のユーザー名を設定します。`set_username(&mut self, username)` および `get_username() -> &Option<String>` も使用できます。
- `password(mut self, password: impl Into<String>) -> Self` — 認証用のパスワードを設定します。`set_password(&mut self, password)` および `get_password() -> &Option<String>` も使用できます。
- `tls_server_name(mut self, value: impl Into<String>) -> Self` — TLS 証明書の検証名を上書きします。`set_tls_server_name(&mut self, value)` および `get_tls_server_name() -> &Option<String>` も使用できます。
- `secure(mut self, secure: bool) -> Self` — URI スキームが `http://` の場合や省略されている場合でも TLS を有効にします。`set_secure(&mut self, secure)` および `is_secure() -> bool` も使用できます。
- `ca_certificate(mut self, value: impl Into<String>) -> Self` — カスタム CA 証明書ファイルのパスを設定します。`set_ca_certificate(&mut self, value)` および `get_ca_certificate() -> &Option<String>` も使用できます。
- `client_certificate(mut self, value: impl Into<String>) -> Self` — 相互 TLS に使用するクライアント証明書ファイルのパスを設定します。`set_client_certificate(&mut self, value)` および `get_client_certificate() -> &Option<String>` も使用できます。
- `client_key(mut self, value: impl Into<String>) -> Self` — 相互 TLS に使用するクライアント秘密鍵ファイルのパスを設定します。`set_client_key(&mut self, value)` および `get_client_key() -> &Option<String>` も使用できます。
- `connect_timeout(mut self, timeout: Duration) -> Self` — 最大接続待機時間を設定します。`set_connect_timeout(&mut self, timeout)` および `get_connect_timeout() -> Duration` も使用できます。
- `rpc_timeout(mut self, timeout: Duration) -> Self` — RPC ごとのタイムアウトを設定します。`set_rpc_timeout(&mut self, timeout)` および `get_rpc_timeout() -> Duration` も使用できます。
- `keepalive_time(mut self, value: Duration) -> Self` — keep-alive プローブの間隔を設定します。`set_keepalive_time(&mut self, value)` および `get_keepalive_time() -> Duration` も使用できます。
- `keepalive_timeout(mut self, value: Duration) -> Self` — keep-alive プローブのタイムアウトを設定します。`set_keepalive_timeout(&mut self, value)` および `get_keepalive_timeout() -> Duration` も使用できます。
- `keepalive_while_idle(mut self, value: bool) -> Self` — アイドル状態のときに keep-alive プローブを送信するかどうかを設定します。`set_keepalive_while_idle(&mut self, value)` および `get_keepalive_while_idle() -> bool` も使用できます。
- `database(mut self, database: impl Into<String>) -> Self` — 接続時に選択するデータベースを設定します。`set_database(&mut self, database)` および `get_database() -> &str` も使用できます。
- `retry(mut self, retry: RetryConfig) -> Self` — 再試行ポリシーを設定します。`set_retry(&mut self, retry)` および `get_retry() -> &RetryConfig` も使用できます。
- `telemetry(mut self, telemetry: TelemetryConfig) -> Self` — テレメトリー設定を設定します。`set_telemetry(&mut self, telemetry)` および `get_telemetry() -> &TelemetryConfig` も使用できます。
- `username_password(self, username: &str, password: &str) -> Self` — 両方の認証情報を設定し、`token()` が明示的に呼び出されていない限りトークンを導出します。

</NextChannel>

<NextChannel action="include">

- `uri(mut self, uri: impl Into<String>) -> Self` — サーバー URI を設定します。`set_uri(&mut self, uri)` および `get_uri() -> &str` も使用できます。
- `token(mut self, token: impl Into<String>) -> Self` — アクセストークンを設定します。`set_token(&mut self, token)` および `get_token() -> &Option<String>` も使用できます。
- `username(mut self, username: impl Into<String>) -> Self` — 認証用のユーザー名を設定します。`set_username(&mut self, username)` および `get_username() -> &Option<String>` も使用できます。
- `password(mut self, password: impl Into<String>) -> Self` — 認証用のパスワードを設定します。`set_password(&mut self, password)` および `get_password() -> &Option<String>` も使用できます。
- `tls_server_name(mut self, value: impl Into<String>) -> Self` — TLS 証明書の検証名を上書きします。`set_tls_server_name(&mut self, value)` および `get_tls_server_name() -> &Option<String>` も使用できます。
- `secure(mut self, secure: bool) -> Self` — URI スキームが `http://` の場合や省略されている場合でも TLS を有効にします。`set_secure(&mut self, secure)` および `is_secure() -> bool` も使用できます。
- `ca_certificate(mut self, value: impl Into<String>) -> Self` — カスタム CA 証明書ファイルのパスを設定します。`set_ca_certificate(&mut self, value)` および `get_ca_certificate() -> &Option<String>` も使用できます。
- `client_certificate(mut self, value: impl Into<String>) -> Self` — 相互 TLS に使用するクライアント証明書ファイルのパスを設定します。`set_client_certificate(&mut self, value)` および `get_client_certificate() -> &Option<String>` も使用できます。
- `client_key(mut self, value: impl Into<String>) -> Self` — 相互 TLS に使用するクライアント秘密鍵ファイルのパスを設定します。`set_client_key(&mut self, value)` および `get_client_key() -> &Option<String>` も使用できます。
- `connect_timeout(mut self, timeout: Duration) -> Self` — 最大接続待機時間を設定します。`set_connect_timeout(&mut self, timeout)` および `get_connect_timeout() -> Duration` も使用できます。
- `rpc_timeout(mut self, timeout: Duration) -> Self` — RPC ごとのタイムアウトを設定します。`set_rpc_timeout(&mut self, timeout)` および `get_rpc_timeout() -> Duration` も使用できます。
- `keepalive_time(mut self, value: Duration) -> Self` — keep-alive プローブの間隔を設定します。`set_keepalive_time(&mut self, value)` および `get_keepalive_time() -> Duration` も使用できます。
- `keepalive_timeout(mut self, value: Duration) -> Self` — keep-alive プローブのタイムアウトを設定します。`set_keepalive_timeout(&mut self, value)` および `get_keepalive_timeout() -> Duration` も使用できます。
- `keepalive_while_idle(mut self, value: bool) -> Self` — アイドル状態のときに keep-alive プローブを送信するかどうかを設定します。`set_keepalive_while_idle(&mut self, value)` および `get_keepalive_while_idle() -> bool` も使用できます。
- `zstd_compression(mut self, enabled: bool) -> Self` — 送受信する gRPC メッセージの zstd 圧縮を有効または無効にします。デフォルトでは無効です。`set_zstd_compression(&mut self, enabled)` および `get_zstd_compression() -> bool` も使用できます。この設定は、グローバルクラスターのフェイルオーバー時を含め、クライアントがチャネルを再構築する場合も保持されます。
- `database(mut self, database: impl Into<String>) -> Self` — 接続時に選択するデータベースを設定します。`set_database(&mut self, database)` および `get_database() -> &str` も使用できます。
- `retry(mut self, retry: RetryConfig) -> Self` — 再試行ポリシーを設定します。`set_retry(&mut self, retry)` および `get_retry() -> &RetryConfig` も使用できます。
- `telemetry(mut self, telemetry: TelemetryConfig) -> Self` — テレメトリー設定を設定します。`set_telemetry(&mut self, telemetry)` および `get_telemetry() -> &TelemetryConfig` も使用できます。
- `username_password(self, username: &str, password: &str) -> Self` — 両方の認証情報を設定し、`token()` が明示的に呼び出されていない限りトークンを導出します。

</NextChannel>

## 例\{#example}

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN")
    .database("books");
let client = ClientV2::new(&config).await?;
```
