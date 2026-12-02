---
title: "drop_snapshot() | Rust"
slug: /rust/rust/Snapshots-drop_snapshot
sidebar_label: "drop_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除 Collection 的快照。 | Rust"
type: origin
token: shared-Snapshots-drop_snapshot
displayed_sidebar: rustSidebar

---

# drop_snapshot()

删除 Collection 的快照。

```rust
pub async fn drop_snapshot(&self, request: DropSnapshotRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    拥有该快照的 Collection 的名称。必需。

- `snapshot_name: String`

    要删除的快照名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
client.drop_snapshot(request).await?;
```
