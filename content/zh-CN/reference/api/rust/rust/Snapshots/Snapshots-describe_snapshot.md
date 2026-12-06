---
title: "describe_snapshot() | Rust"
slug: /rust/rust/Snapshots-describe_snapshot
sidebar_label: "describe_snapshot()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "描述 Collection 的快照。 | Rust"
type: origin
token: shared-Snapshots-describe_snapshot
displayed_sidebar: rustSidebar

---

# describe_snapshot()

描述 Collection 的快照。

```rust
pub async fn describe_snapshot(&self, request: DescribeSnapshotRequest) -> Result<DescribeSnapshotResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DescribeSnapshotRequest::builder()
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

    要描述的快照名称。必需。

**返回类型：**

*Result\<DescribeSnapshotResponse\>*

**返回：**

**DescribeSnapshotResponse** 包含快照详细信息。如果操作失败，则返回 `Error`。

```rust
DescribeSnapshotResponse
    name() // -> &str
    description() // -> &str
    collection_name() // -> &str
    partition_names() // -> &[String]
    create_ts() // -> i64
    s3_location() // -> &str
```

**方法：**

<NextChannel action="exclude">

- `name()` （*&str*） -

    快照的名称。

- `description()` （*&str*） -

    快照的描述。

- `collection_name()` （*&str*） -

    该快照所来自的 Collection。

- `partition_names()` （*&[String]*） -

    该快照涵盖的 Partition。

- `create_ts()` （*i64*） -

    快照创建时的时间戳。

- `s3_location()` （*&str*） -

    快照数据的 S3 位置。

</NextChannel>

<NextChannel action="include">

- `name()` (*&str*)

    快照的名称。

- `description()` (*&str*)

    快照的描述。

- `collection_name()` (*&str*)

    该快照所来自的 Collection。

- `partition_names()` (*&[String]*)

    该快照涵盖的 Partition。

- `create_ts()` (*i64*)

    快照创建时的时间戳。

- `s3_location()` (*&str*)

    快照数据的 S3 位置。

</NextChannel>

## 示例\{#example}

```rust
let request = DescribeSnapshotRequest::builder()
    .collection_name("books")
    .snapshot_name("snapshot_1")
    .build()?;
let resp = client.describe_snapshot(request).await?;
println!("created at {}", resp.create_ts());
```
