---
title: "TelemetryConfig | Rust"
slug: /rust/rust/Client-TelemetryConfig
sidebar_label: "TelemetryConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "クライアント側のテレメトリー設定。 | Rust"
type: origin
token: shared-Client-TelemetryConfig
displayed_sidebar: rustSidebar

---

# TelemetryConfig

クライアント側のテレメトリー設定です。

```rust
use milvus::v2::types::TelemetryConfig;
```

[ConnectConfig](./Client-ConnectConfig) の `telemetry` フィールドで構成します。テレメトリーはデフォルトで有効です。初期の `enabled` 値が `false` の場合、ハートビートタスクは開始されません。すでに実行中のクライアントがサーバーコマンドによって無効化されると、操作コレクションとメトリクスペイロードは停止しますが、軽量なコマンドハートビートは引き続き確認応答を配信し、後続の再有効化を受信します。

## 構築\{#construction}

- `TelemetryConfig::new() -> TelemetryConfig`

    `enabled = true`、`heartbeat_interval = 10s`、`sampling_rate = 1.0`、`error_max_count = 100`、`client_id = ""` という SDK のデフォルト値で初期化されたテレメトリー設定を作成します。

**パラメーター：**

| パラメーター | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `enabled` | `bool` | `true` | 接続の開始時にテレメトリーを有効にするかどうか。 |
| `heartbeat_interval` | `Duration` | `10s` | ハートビートの間隔です。クライアントがテレメトリーランタイムを構築するとき、ゼロ値は 10 秒のデフォルト値に正規化されます。 |
| `sampling_rate` | `f64` | `1.0` | 操作のサンプリングレートです。値は `0.0..=1.0` にクランプされます。 |
| `error_max_count` | `usize` | `100` | クライアントが保持する直近のエラーの最大数です。クライアントがテレメトリーランタイムを構築するとき、ゼロ値は 100 に正規化されます。 |
| `client_id` | `String` | `""` | 固定されたクライアント識別子で、プロセスを再起動しても安定したままです。空の値の場合、新しいプロセスローカルの UUID を生成するよう SDK に要求します。 |

**メソッド：**

各フィールドには、所有権を消費するセッター、可変セッター、およびゲッターがあります。

<NextChannel action="exclude">

- `enabled(mut self, enabled: bool) -> Self` — 接続の開始時にテレメトリーを有効または無効にします。`set_enabled(&mut self, enabled)` と `is_enabled() -> bool` も使用できます。
- `heartbeat_interval(mut self, interval: Duration) -> Self` — ハートビートの間隔を設定します。`set_heartbeat_interval(&mut self, interval)` と `get_heartbeat_interval() -> Duration` も使用できます。
- `sampling_rate(mut self, rate: f64) -> Self` — 操作のサンプリングレートを設定し、`0.0..=1.0` にクランプします。`set_sampling_rate(&mut self, rate)` と `get_sampling_rate() -> f64` も使用できます。
- `error_max_count(mut self, count: usize) -> Self` — 保持する直近のエラーの最大数を設定します。`set_error_max_count(&mut self, count)` と `get_error_max_count() -> usize` も使用できます。
- `client_id(mut self, client_id: impl Into<String>) -> Self` — 安定したクライアント識別子を固定します。`set_client_id(&mut self, client_id)` と `get_client_id() -> &str` も使用できます。

</NextChannel>

<NextChannel action="include">

- `enabled(mut self, enabled: bool) -> Self`

    接続の開始時にテレメトリーを有効または無効にします。`set_enabled(&mut self, enabled)` と `is_enabled() -> bool` も使用できます。

- `heartbeat_interval(mut self, interval: Duration) -> Self`

    ハートビートの間隔を設定します。`set_heartbeat_interval(&mut self, interval)` と `get_heartbeat_interval() -> Duration` も使用できます。

- `sampling_rate(mut self, rate: f64) -> Self`

    操作のサンプリングレートを設定し、`0.0..=1.0` にクランプします。`set_sampling_rate(&mut self, rate)` と `get_sampling_rate() -> f64` も使用できます。

- `error_max_count(mut self, count: usize) -> Self`

    保持する直近のエラーの最大数を設定します。`set_error_max_count(&mut self, count)` と `get_error_max_count() -> usize` も使用できます。

- `client_id(mut self, client_id: impl Into<String>) -> Self`

    安定したクライアント識別子を固定します。`set_client_id(&mut self, client_id)` と `get_client_id() -> &str` も使用できます。

</NextChannel>

## 例\{#example}

```rust
use milvus::v2::prelude::*;

let telemetry = TelemetryConfig::new()
    .enabled(true)
    .sampling_rate(0.5)
    .error_max_count(50);
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN")
    .telemetry(telemetry);
let client = ClientV2::new(&config).await?;
```
