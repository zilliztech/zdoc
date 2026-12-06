---
title: "flush() | Rust"
slug: /rust/rust/Management-flush
sidebar_label: "flush()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将所请求 Collection 的待插入数据刷写到持久化存储中。 | Rust"
type: origin
token: shared-Management-flush
displayed_sidebar: rustSidebar

---

# flush()

将所请求 Collection 的待插入数据刷写到持久化存储中。

```rust
pub async fn flush(&self, request: FlushRequest) -> Result<FlushResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = FlushRequest::builder()
    .collection_names(["books"])
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_names: Vec<String>`

    要刷写的 Collection 名称。至少需要一个非空值。

- `wait_flushed_ms: i64`

    等待所有返回的 Segment 完成刷写的最长时间。零表示无限期等待；负值无效。

**返回类型：**

*Result\<FlushResponse\>*

**返回值：**

一个 **FlushResponse**，其中包含已刷写的 Segment ID 和时间戳。如果操作失败，则返回 `Error`。

```rust
FlushResponse
    database_name() // -> &str
    segment_ids() // -> &HashMap<String, Vec<i64>>
    flush_timestamps() // -> &HashMap<String, u64>
```

**方法：**

<NextChannel action="exclude">

- `database_name()` （*&str*）-

    包含已刷写 Collection 的 Database。

- `segment_ids()` （*&HashMap&lt;String, Vec&lt;i64&gt;&gt;*）-

    为每个已刷写的 Collection 生成的 Segment ID。

- `flush_timestamps()` （*&HashMap&lt;String, u64&gt;*）-

    每个 Collection 的刷写时间戳。

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    包含已刷写 Collection 的 Database。

- `segment_ids()` (*&HashMap&lt;String, Vec&lt;i64&gt;&gt;*)

    为每个已刷写的 Collection 生成的 Segment ID。

- `flush_timestamps()` (*&HashMap&lt;String, u64&gt;*)

    每个 Collection 的刷写时间戳。

</NextChannel>

## 示例\{#example}

```rust
let request = FlushRequest::builder()
    .collection_names(["books"])
    .wait_flushed_ms(60_000)
    .build()?;
let resp = client.flush(request).await?;
```
