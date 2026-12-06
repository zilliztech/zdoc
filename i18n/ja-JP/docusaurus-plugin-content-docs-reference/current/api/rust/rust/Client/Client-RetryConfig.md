---
title: "RetryConfig | Rust"
slug: /rust/rust/Client-RetryConfig
sidebar_label: "RetryConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "V2 RPC 呼び出しに適用される再試行ポリシーです。 | Rust"
type: origin
token: shared-Client-RetryConfig
displayed_sidebar: rustSidebar

---

# RetryConfig

V2 RPC 呼び出しに適用される再試行ポリシーです。

```rust
use milvus::v2::types::RetryConfig;
```

[ConnectConfig](./Client-ConnectConfig) の `retry` フィールドを介して設定されます。デフォルト値は SDK ポリシーと一致しており、指数バックオフを使用して最大 75 回試行し、サーバー側のレート制限応答の再試行が有効になっています。

## 構築\{#construction}

- `RetryConfig::new() -> RetryConfig`

    SDK のデフォルトで初期化された値を生成します。デフォルト値は `max_attempts = 75`、`max_retry_timeout = Duration::ZERO`、`initial_backoff = 10ms`、`max_backoff = 3s`、`backoff_multiplier = 3.0`、`retry_on_rate_limit = true` です。

**パラメーター:**

| パラメーター | 型 | デフォルト | 説明 |
| --- | --- | --- | --- |
| `max_attempts` | `u32` | `75` | 初回の RPC 呼び出しを含む最大試行回数です。 |
| `max_retry_timeout` | `Duration` | `Duration::ZERO` | 1 つの RPC の再試行に費やす最大実時間です。ゼロを指定すると、この制限が無効になります。 |
| `initial_backoff` | `Duration` | `10ms` | 2 回目の試行までの待機時間です。 |
| `max_backoff` | `Duration` | `3s` | 試行間の待機時間の上限です。 |
| `backoff_multiplier` | `f64` | `3.0` | 失敗した各試行の後、待機時間に適用される乗数です。 |
| `retry_on_rate_limit` | `bool` | `true` | サーバー側のレート制限応答を再試行できるかどうかです。 |

**メソッド:**

各フィールドには、所有権を消費するセッター、可変セッター、ゲッターがあります。

<NextChannel action="exclude">

- `max_attempts(mut self, value: u32) -> Self` — 最大試行回数を設定します。`set_max_attempts(&mut self, value)` および `get_max_attempts() -> u32` も使用できます。
- `max_retry_timeout(mut self, value: Duration) -> Self` — 再試行の最大実時間を設定します。`set_max_retry_timeout(&mut self, value)` および `get_max_retry_timeout() -> Duration` も使用できます。
- `initial_backoff(mut self, value: Duration) -> Self` — 2 回目の試行までの待機時間を設定します。`set_initial_backoff(&mut self, value)` および `get_initial_backoff() -> Duration` も使用できます。
- `max_backoff(mut self, value: Duration) -> Self` — 試行間の待機時間の上限を設定します。`set_max_backoff(&mut self, value)` および `get_max_backoff() -> Duration` も使用できます。
- `backoff_multiplier(mut self, value: f64) -> Self` — 待機時間の乗数を設定します。`set_backoff_multiplier(&mut self, value)` および `get_backoff_multiplier() -> f64` も使用できます。
- `retry_on_rate_limit(mut self, value: bool) -> Self` — レート制限応答を再試行するかどうかを設定します。`set_retry_on_rate_limit(&mut self, value)` および `get_retry_on_rate_limit() -> bool` も使用できます。

</NextChannel>

<NextChannel action="include">

- `max_attempts(mut self, value: u32) -> Self`

    最大試行回数を設定します。`set_max_attempts(&mut self, value)` および `get_max_attempts() -> u32` も使用できます。

- `max_retry_timeout(mut self, value: Duration) -> Self`

    再試行の最大実時間を設定します。`set_max_retry_timeout(&mut self, value)` および `get_max_retry_timeout() -> Duration` も使用できます。

- `initial_backoff(mut self, value: Duration) -> Self`

    2 回目の試行までの待機時間を設定します。`set_initial_backoff(&mut self, value)` および `get_initial_backoff() -> Duration` も使用できます。

- `max_backoff(mut self, value: Duration) -> Self`

    試行間の待機時間の上限を設定します。`set_max_backoff(&mut self, value)` および `get_max_backoff() -> Duration` も使用できます。

- `backoff_multiplier(mut self, value: f64) -> Self`

    待機時間の乗数を設定します。`set_backoff_multiplier(&mut self, value)` および `get_backoff_multiplier() -> f64` も使用できます。

- `retry_on_rate_limit(mut self, value: bool) -> Self`

    レート制限応答を再試行するかどうかを設定します。`set_retry_on_rate_limit(&mut self, value)` および `get_retry_on_rate_limit() -> bool` も使用できます。

</NextChannel>

## 例\{#example}

```rust
use milvus::v2::prelude::*;

let retry = RetryConfig::new()
    .max_attempts(10)
    .retry_on_rate_limit(true);
let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN")
    .retry(retry);
let client = ClientV2::new(&config).await?;
```
