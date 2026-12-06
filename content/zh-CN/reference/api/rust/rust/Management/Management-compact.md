---
title: "compact() | Rust"
slug: /rust/rust/Management-compact
sidebar_label: "compact()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "为 Collection 启动 Compaction 操作。 | Rust"
type: origin
token: shared-Management-compact
displayed_sidebar: rustSidebar

---

# compact()

为 Collection 启动 Compaction 操作。

```rust
pub async fn compact(&self, request: CompactRequest) -> Result<CompactResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = CompactRequest::builder()
    .collection_name("books")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要执行 Compaction 的 Collection 名称。必填。

- `target_size: i64`

    Compaction 后的目标 Segment 大小，以 `target_size_unit` 为单位表示。值为零表示服务器选择其默认目标大小。

- `target_size_unit: TargetSizeUnit`

    `target_size` 的单位；该值在发送到 Milvus 之前会转换为 MB。默认为 `TargetSizeUnit::MB`。

    此枚举指定 `Compact()` 中 `target_size` 参数的单位。

    ```rust
    pub enum TargetSizeUnit {
        B,
        KB,
        MB,
        GB,
        TB,
        PB,
    }
    ```

    **常量：**

    - **B**

        字节。

    - **KB**

        千字节。

    - **MB**

        兆字节。

    - **GB**

        吉字节。

    - **TB**

        太字节。

    - **PB**

        拍字节。

- `clustering_compaction: bool`

    是否运行聚簇 Compaction。默认为 `false`。

- `is_l0: bool`

    是否运行 L0 Compaction。默认为 `false`。

**返回类型：**

*Result\<CompactResponse\>*

**返回：**

一个 **CompactResponse**，其中包含 Compaction 操作的 ID 和计划数。如果操作失败，则返回 `Error`。

```rust
CompactResponse
    compaction_id() // -> i64
    plan_count() // -> i64
```

**方法：**

<NextChannel action="exclude">

- `compaction_id()` (*i64*) -

    Compaction 操作的 ID。

- `plan_count()` (*i64*) -

    生成的 Compaction 计划数。

</NextChannel>

<NextChannel action="include">

- `compaction_id()` (*i64*)

    Compaction 操作的 ID。

- `plan_count()` (*i64*)

    生成的 Compaction 计划数。

</NextChannel>

## 示例\{#example}

```rust
let request = CompactRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.compact(request).await?;
println!("compaction_id: {}", resp.compaction_id());
```
