---
title: "flush_all() | Rust"
slug: /rust/rust/Management-flush_all
sidebar_label: "flush_all()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将所有 Collection 的待插入数据刷新到持久化存储中。 | Rust"
type: origin
token: shared-Management-flush_all
displayed_sidebar: rustSidebar

---

# flush_all()

将所有 Collection 的待插入数据刷新到持久化存储中。

```rust
pub async fn flush_all(&self, request: FlushAllRequest) -> Result<FlushAllResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = FlushAllRequest::builder()
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `wait_flushed_ms: i64`

    等待集群范围内的刷新完成的最长时间。值为零时无限期等待；负值无效。

**返回类型：**

*Result\<FlushAllResponse\>*

**返回：**

包含 flush-all 时间戳的 **FlushAllResponse**。如果操作失败，则返回 `Error`。

```rust
FlushAllResponse
    flush_all_timestamp() // -> u64
```

**方法：**

<NextChannel action="exclude">

- `flush_all_timestamp()`（*u64*）-

    flush-all 操作的时间戳。

</NextChannel>

<NextChannel action="include">

- `flush_all_timestamp()` (*u64*)

    flush-all 操作的时间戳。

</NextChannel>

## 示例\{#example}

```rust
let request = FlushAllRequest::builder()
    .wait_flushed_ms(60_000)
    .build()?;
let resp = client.flush_all(request).await?;
println!("flush_all_ts: {}", resp.flush_all_timestamp());
```
