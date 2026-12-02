---
title: "unpin_snapshot_data() | Rust"
slug: /rust/rust/Snapshots-unpin_snapshot_data
sidebar_label: "unpin_snapshot_data()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "释放由 PinSnapshotData 创建的快照数据 pin。 | Rust"
type: origin
token: shared-Snapshots-unpin_snapshot_data
displayed_sidebar: rustSidebar

---

# unpin_snapshot_data()

释放由 [PinSnapshotData](./Snapshots-pin_snapshot_data) 创建的快照数据 pin。

```rust
pub async fn unpin_snapshot_data(&self, request: UnpinSnapshotDataRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = UnpinSnapshotDataRequest::builder()
    .pin_id(pin_id)
    .build()?;
```

**请求字段：**

- `pin_id: i64`

    要释放的数据 pin 的标识符，由 [PinSnapshotData](./Snapshots-pin_snapshot_data) 返回。必须大于零。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = UnpinSnapshotDataRequest::builder()
    .pin_id(pin_id)
    .build()?;
client.unpin_snapshot_data(request).await?;
```
