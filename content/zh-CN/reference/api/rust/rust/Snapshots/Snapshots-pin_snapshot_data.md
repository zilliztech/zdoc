---
title: "pin_snapshot_data() | Rust"
slug: /rust/rust/Snapshots-pin_snapshot_data
sidebar_label: "pin_snapshot_data()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "固定快照引用的数据，使其不会被回收。 | Rust"
type: origin
token: shared-Snapshots-pin_snapshot_data
displayed_sidebar: rustSidebar

---

# pin_snapshot_data()

固定快照引用的数据，使其不会被回收。

```rust
pub async fn pin_snapshot_data(&self, request: PinSnapshotDataRequest) -> Result<PinSnapshotDataResponse>
```

`ttl_seconds` 为 `0` 表示该 pin 永不过期；否则，它会在指定的秒数后自动过期。返回的 pin ID 会传递给 [UnpinSnapshotData](./Snapshots-unpin_snapshot_data)。

## 请求语法\{#request-syntax}

```rust
let request = PinSnapshotDataRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .ttl_seconds(3600)
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    拥有该快照的 Collection 的名称。必需。

- `snapshot_name: String`

    要固定其数据的快照的名称。必需。

- `ttl_seconds: i64`

    pin 在自动过期之前保持有效的秒数；`0` 表示该 pin 永不过期。不得为负数。

**返回类型：**

*Result\<PinSnapshotDataResponse\>*

**返回：**

**PinSnapshotDataResponse** 包含该 pin 的 ID。如果操作失败，则返回 `Error`。

```rust
PinSnapshotDataResponse
    pin_id() // -> i64
```

**方法：**

<NextChannel action="exclude">

- `pin_id()` （*i64*） -

    该 pin 的 ID。

</NextChannel>

<NextChannel action="include">

- `pin_id()` (*i64*)

    该 pin 的 ID。

</NextChannel>

## 示例\{#example}

```rust
let request = PinSnapshotDataRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .ttl_seconds(3600)
    .build()?;
let resp = client.pin_snapshot_data(request).await?;
println!("pin_id: {}", resp.pin_id());
```
