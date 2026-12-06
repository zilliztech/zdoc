---
title: "list_snapshots() | Rust"
slug: /rust/rust/Snapshots-list_snapshots
sidebar_label: "list_snapshots()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出 Collection 的快照名称；如果省略 Collection 名称，则列出整个 Database 的快照名称。 | Rust"
type: origin
token: shared-Snapshots-list_snapshots
displayed_sidebar: rustSidebar

---

# list_snapshots()

列出 Collection 的快照名称；如果省略 Collection 名称，则列出整个 Database 的快照名称。

```rust
pub async fn list_snapshots(&self, request: ListSnapshotsRequest) -> Result<ListSnapshotsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListSnapshotsRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要列出其快照的 Collection 的名称。为空时，返回 Database 中的所有快照。

**返回类型：**

*Result\<ListSnapshotsResponse\>*

**返回：**

包含快照名称的 **ListSnapshotsResponse**。如果操作失败，则返回 `Error`。

```rust
ListSnapshotsResponse
    snapshots() // -> &[String]
```

**方法：**

<NextChannel action="exclude">

- `snapshots()` （*&[String]*） -

    快照的名称。

</NextChannel>

<NextChannel action="include">

- `snapshots()` (*&[String]*)

    快照的名称。

</NextChannel>

## 示例\{#example}

```rust
let request = ListSnapshotsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_snapshots(request).await?;
for name in resp.snapshots() {
    println!("snapshot: {name}");
}
```
