---
title: "insert() | Rust"
slug: /rust/rust/Vector-insert
sidebar_label: "insert()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将 Entity 插入 Collection，并返回分配给新行的主键。 | Rust"
type: origin
token: shared-Vector-insert
displayed_sidebar: rustSidebar

---

# insert()

将 Entity 插入 Collection，并返回分配给新行的主键。

```rust
pub async fn insert(&self, request: InsertRequest) -> Result<InsertResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = InsertRequest::builder()
    .collection_name("books")
    .columns(vec![
        FieldData::Int64 {
            name: "id".into(),
            values: vec![1, 2],
        },
        FieldData::FloatVector {
            name: "vector".into(),
            values: vec![vec![0.1, 0.2], vec![0.3, 0.4]],
        },
    ])
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要插入到的 Collection 的名称。必填。

- `partition_name: String`

    要插入到的 Partition 的名称；为空时使用默认 Partition。

- `columns: Vec<FieldData>`

    按列组织的字段值，每个字段对应一个 `FieldData` 条目，按行顺序排列。请参见 [FieldData](./Vector-FieldData)。

- `rows: Vec<EntityRow>`

    以 JSON 对象表示的行式 Entity。不能同时提供 `columns` 和 `rows`。使用 `row()` 添加一个 Entity。请参见 [EntityRow](./Vector-EntityRow)。

- `rls_principal: Option<String>`

    用于强制执行行级安全性的主体名称。对于针对启用了 RLS 的 Collection 的请求，除非设置了 `skip_rls`，否则此参数为必需项。

- `skip_rls: bool`

    请求是否显式绕过行级安全性。该值默认为 `false`。

**返回类型：**

*Result\<InsertResponse\>*

**返回：**

变更结果，包括分配的主键和每行状态。如果操作失败，则返回 `Error`。

```rust
DmlResponse
    ids() // -> &Ids
    succeeded_indices() // -> &[u32]
    failed_indices() // -> &[u32]
    is_acknowledged() // -> bool
    insert_count() // -> i64
    delete_count() // -> i64
    upsert_count() // -> i64
    timestamp() // -> u64
    cost() // -> i64
```

**方法：**

<NextChannel action="exclude">

- `ids()` (*&Ids*) -

    分配给变更行的主键。请参见 [Ids](./Vector-Ids)。

- `succeeded_indices()` (*&[u32]*) -

    成功的行索引。

- `failed_indices()` (*&[u32]*) -

    失败的行索引。

- `is_acknowledged()` (*bool*) -

    服务器是否已确认此变更。

- `insert_count()` (*i64*) -

    插入的行数。

- `delete_count()` (*i64*) -

    删除的行数。

- `upsert_count()` (*i64*) -

    执行 upsert 的行数。

- `timestamp()` (*u64*) -

    变更时间戳。

- `cost()` (*i64*) -

    服务器报告的执行成本。

</NextChannel>

<NextChannel action="include">

- `ids()` (*&Ids*)

    分配给变更行的主键。请参见 [Ids](./Vector-Ids)。

- `succeeded_indices()` (*&[u32]*)

    成功的行索引。

- `failed_indices()` (*&[u32]*)

    失败的行索引。

- `is_acknowledged()` (*bool*)

    服务器是否已确认此变更。

- `insert_count()` (*i64*)

    插入的行数。

- `delete_count()` (*i64*)

    删除的行数。

- `upsert_count()` (*i64*)

    执行 upsert 的行数。

- `timestamp()` (*u64*)

    变更时间戳。

- `cost()` (*i64*)

    服务器报告的执行成本。

</NextChannel>

## 示例\{#example}

```rust
let request = InsertRequest::builder()
    .collection_name("books")
    .columns(vec![
        FieldData::Int64 {
            name: "id".into(),
            values: vec![1, 2],
        },
        FieldData::FloatVector {
            name: "vector".into(),
            values: vec![vec![0.1, 0.2], vec![0.3, 0.4]],
        },
    ])
    .build()?;
let resp = client.insert(request).await?;
```
