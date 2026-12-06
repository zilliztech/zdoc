---
title: "RetryConfig | Rust"
slug: /rust/rust/Client-RetryConfig
sidebar_label: "RetryConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "应用于 V2 RPC 调用的重试策略。 | Rust"
type: origin
token: shared-Client-RetryConfig
displayed_sidebar: rustSidebar

---

# RetryConfig

应用于 V2 RPC 调用的重试策略。

```rust
use milvus::v2::types::RetryConfig;
```

可通过 `retry` 字段在 [ConnectConfig](./Client-ConnectConfig) 上配置。默认值与 SDK 策略一致：最多进行 75 次尝试，采用指数退避，并启用对服务器端速率限制响应的重试。

## 构造函数\{#construction}

- `RetryConfig::new() -> RetryConfig`

    创建一个使用 SDK 默认值初始化的值：`max_attempts = 75`、`max_retry_timeout = Duration::ZERO`、`initial_backoff = 10ms`、`max_backoff = 3s`、`backoff_multiplier = 3.0`、`retry_on_rate_limit = true`。

**参数：**

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `max_attempts` | `u32` | `75` | 最大尝试次数，包括初始 RPC 调用。 |
| `max_retry_timeout` | `Duration` | `Duration::ZERO` | 重试单个 RPC 时允许花费的最长实际耗时。值为零会禁用此限制。 |
| `initial_backoff` | `Duration` | `10ms` | 第二次尝试前的延迟。 |
| `max_backoff` | `Duration` | `3s` | 各次尝试之间延迟的上限。 |
| `backoff_multiplier` | `f64` | `3.0` | 每次尝试失败后应用于延迟的乘数。 |
| `retry_on_rate_limit` | `bool` | `true` | 是否可重试服务器端速率限制响应。 |

**方法：**

每个字段都有一个消耗型 setter、一个可变 setter 和一个 getter。

<NextChannel action="exclude">

- `max_attempts(mut self, value: u32) -> Self`：设置最大尝试次数。还提供 `set_max_attempts(&mut self, value)` 和 `get_max_attempts() -> u32`。
- `max_retry_timeout(mut self, value: Duration) -> Self`：设置最长实际重试时间。还提供 `set_max_retry_timeout(&mut self, value)` 和 `get_max_retry_timeout() -> Duration`。
- `initial_backoff(mut self, value: Duration) -> Self`：设置第二次尝试前的延迟。还提供 `set_initial_backoff(&mut self, value)` 和 `get_initial_backoff() -> Duration`。
- `max_backoff(mut self, value: Duration) -> Self`：设置各次尝试之间延迟的上限。还提供 `set_max_backoff(&mut self, value)` 和 `get_max_backoff() -> Duration`。
- `backoff_multiplier(mut self, value: f64) -> Self`：设置延迟乘数。还提供 `set_backoff_multiplier(&mut self, value)` 和 `get_backoff_multiplier() -> f64`。
- `retry_on_rate_limit(mut self, value: bool) -> Self`：设置是否重试速率限制响应。还提供 `set_retry_on_rate_limit(&mut self, value)` 和 `get_retry_on_rate_limit() -> bool`。

</NextChannel>

<NextChannel action="include">

- `max_attempts(mut self, value: u32) -> Self`

    设置最大尝试次数。还提供 `set_max_attempts(&mut self, value)` 和 `get_max_attempts() -> u32`。

- `max_retry_timeout(mut self, value: Duration) -> Self`

    设置最长实际重试时间。还提供 `set_max_retry_timeout(&mut self, value)` 和 `get_max_retry_timeout() -> Duration`。

- `initial_backoff(mut self, value: Duration) -> Self`

    设置第二次尝试前的延迟。还提供 `set_initial_backoff(&mut self, value)` 和 `get_initial_backoff() -> Duration`。

- `max_backoff(mut self, value: Duration) -> Self`

    设置各次尝试之间延迟的上限。还提供 `set_max_backoff(&mut self, value)` 和 `get_max_backoff() -> Duration`。

- `backoff_multiplier(mut self, value: f64) -> Self`

    设置延迟乘数。还提供 `set_backoff_multiplier(&mut self, value)` 和 `get_backoff_multiplier() -> f64`。

- `retry_on_rate_limit(mut self, value: bool) -> Self`

    设置是否重试速率限制响应。还提供 `set_retry_on_rate_limit(&mut self, value)` 和 `get_retry_on_rate_limit() -> bool`。

</NextChannel>

## 示例\{#example}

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
