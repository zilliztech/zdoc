---
title: "create_snapshot() | Rust"
slug: /rust/rust/Snapshots-create_snapshot
sidebar_label: "create_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "创建 Collection 的快照。 | Rust"
type: origin
token: shared-Snapshots-create_snapshot
displayed_sidebar: rustSidebar

---

# create_snapshot()

创建 Collection 的快照。

```rust
pub async fn create_snapshot(&self, request: CreateSnapshotRequest) -> Result<()>
```

`compaction_protection_seconds` 用于在指定时长内保护所引用的 Segment 免受 Compaction 影响；`0` 会禁用保护。

## 请求语法\{#request-syntax}

```rust
let request = CreateSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要创建快照的 Collection 名称。必填。

- `snapshot_name: String`

    要创建的快照的名称。必填。

- `description: String`

    快照的描述。

- `compaction_protection_seconds: i64`

    所引用的 Segment 受 Compaction 保护的秒数；`0` 会禁用保护。不得为负数。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreateSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .compaction_protection_seconds(3600)
    .build()?;
client.create_snapshot(request).await?;
```
