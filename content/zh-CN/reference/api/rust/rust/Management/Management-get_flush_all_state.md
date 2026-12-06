---
title: "get_flush_all_state() | Rust"
slug: /rust/rust/Management-get_flush_all_state
sidebar_label: "get_flush_all_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检索先前一次 flush-all 操作的状态。 | Rust"
type: origin
token: shared-Management-get_flush_all_state
displayed_sidebar: rustSidebar

---

# get_flush_all_state()

检索先前一次 flush-all 操作的状态。

```rust
pub async fn get_flush_all_state(&self, request: GetFlushAllStateRequest) -> Result<GetFlushAllStateResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetFlushAllStateRequest::builder()
    .flush_all_timestamp(flush_all_ts)
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `flush_all_timestamp: u64`

    由先前的 [FlushAll](./Management-flush_all) 操作返回的时间戳。

- `channel_timestamps: HashMap<String, u64>`

    要查询的各通道时间戳，用于替代聚合的 `flush_all_timestamp`。

**返回类型：**

*Result\<GetFlushAllStateResponse\>*

**返回：**

一个 **GetFlushAllStateResponse**，用于指示是否已刷新所有数据。如果操作失败，则返回 `Error`。

```rust
GetFlushAllStateResponse
    is_flushed() // -> bool
```

**方法：**

<NextChannel action="exclude">

- `is_flushed()` （*bool*） -

    是否已刷新所有数据。

</NextChannel>

<NextChannel action="include">

- `is_flushed()` (*bool*)

    是否已刷新所有数据。

</NextChannel>

## 示例\{#example}

```rust
let request = GetFlushAllStateRequest::builder()
    .flush_all_timestamp(flush_all_ts)
    .build()?;
let resp = client.get_flush_all_state(request).await?;
assert!(resp.is_flushed());
```
