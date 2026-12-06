---
title: "TelemetryConfig | Rust"
slug: /rust/rust/Client-TelemetryConfig
sidebar_label: "TelemetryConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "客户端遥测设置。 | Rust"
type: origin
token: shared-Client-TelemetryConfig
displayed_sidebar: rustSidebar

---

# TelemetryConfig

客户端遥测设置。

```rust
use milvus::v2::types::TelemetryConfig;
```

通过 `telemetry` 字段在 [ConnectConfig](./Client-ConnectConfig) 上配置。遥测默认处于启用状态。初始 `enabled` 值为 `false` 时，心跳任务不会启动。如果已运行的客户端被服务端命令禁用，则操作 Collection 和指标负载会停止，而其轻量级命令心跳会继续传递确认，并接收后续的重新启用。

## 构造函数\{#construction}

- `TelemetryConfig::new() -> TelemetryConfig`

    创建使用 SDK 默认值初始化的遥测设置：`enabled = true`、`heartbeat_interval = 10s`、`sampling_rate = 1.0`、`error_max_count = 100` 和 `client_id = ""`。

**参数：**

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `enabled` | `bool` | `true` | 连接启动时是否启用遥测。 |
| `heartbeat_interval` | `Duration` | `10s` | 心跳间隔。在客户端构建遥测运行时，零值会被归一化为默认的 10 秒。 |
| `sampling_rate` | `f64` | `1.0` | 操作采样率。数值会被限制在 `0.0..=1.0` 范围内。 |
| `error_max_count` | `usize` | `100` | 客户端保留的最近错误的最大数量。在客户端构建遥测运行时，零值会被归一化为 100。 |
| `client_id` | `String` | `""` | 固定的客户端标识符，在进程重启后仍保持稳定。空值要求 SDK 生成新的进程本地 UUID。 |

**方法：**

每个字段都提供一个消耗式 setter、一个可变 setter 和一个 getter。

<NextChannel action="exclude">

- `enabled(mut self, enabled: bool) -> Self`——在连接启动时启用或禁用遥测。还可使用 `set_enabled(&mut self, enabled)` 和 `is_enabled() -> bool`。
- `heartbeat_interval(mut self, interval: Duration) -> Self`——设置心跳间隔。还可使用 `set_heartbeat_interval(&mut self, interval)` 和 `get_heartbeat_interval() -> Duration`。
- `sampling_rate(mut self, rate: f64) -> Self`——设置操作采样率，并将数值限制在 `0.0..=1.0` 范围内。还可使用 `set_sampling_rate(&mut self, rate)` 和 `get_sampling_rate() -> f64`。
- `error_max_count(mut self, count: usize) -> Self`——设置保留的最近错误的最大数量。还可使用 `set_error_max_count(&mut self, count)` 和 `get_error_max_count() -> usize`。
- `client_id(mut self, client_id: impl Into<String>) -> Self`——固定客户端标识符，使其保持稳定。还可使用 `set_client_id(&mut self, client_id)` 和 `get_client_id() -> &str`。

</NextChannel>

<NextChannel action="include">

- `enabled(mut self, enabled: bool) -> Self`

    在连接启动时启用或禁用遥测。还可使用 `set_enabled(&mut self, enabled)` 和 `is_enabled() -> bool`。

- `heartbeat_interval(mut self, interval: Duration) -> Self`

    设置心跳间隔。还可使用 `set_heartbeat_interval(&mut self, interval)` 和 `get_heartbeat_interval() -> Duration`。

- `sampling_rate(mut self, rate: f64) -> Self`

    设置操作采样率，并将数值限制在 `0.0..=1.0` 范围内。还可使用 `set_sampling_rate(&mut self, rate)` 和 `get_sampling_rate() -> f64`。

- `error_max_count(mut self, count: usize) -> Self`

    设置保留的最近错误的最大数量。还可使用 `set_error_max_count(&mut self, count)` 和 `get_error_max_count() -> usize`。

- `client_id(mut self, client_id: impl Into<String>) -> Self`

    固定客户端标识符，使其保持稳定。还可使用 `set_client_id(&mut self, client_id)` 和 `get_client_id() -> &str`。

</NextChannel>

## 示例\{#example}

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
