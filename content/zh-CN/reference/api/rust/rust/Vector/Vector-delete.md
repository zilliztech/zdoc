---
title: "delete() | Rust"
slug: /rust/rust/Vector-delete
sidebar_label: "delete()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "删除通过筛选表达式或主键 ID 选中的 Entity。 | Rust"
type: origin
token: shared-Vector-delete
displayed_sidebar: rustSidebar

---

# delete()

删除通过筛选表达式或主键 ID 选中的 Entity。

```rust
pub async fn delete(&self, request: DeleteRequest) -> Result<DeleteResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DeleteRequest::builder()
    .collection_name("books")
    .filter("id in [1, 2, 3]")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要从中删除的 Collection 名称。必填。

- `partition_name: String`

    要从中删除的 Partition 名称。

- `filter: String`

    选择要删除的 Entity 的筛选表达式。与 `ids` 互斥；必须指定恰好一个删除条件。

- `filter_templates: HashMap<String, FilterTemplateValue>`

    筛选表达式引用的占位符值，例如 `{minimum}`。使用 `add_filter_template()` 添加一个占位符。请参见 [FilterTemplateValue](./Vector-FilterTemplateValue)。

- `ids: Ids`

    要删除的 Entity 的主键值。与 `filter` 互斥。请参见 [Ids](./Vector-Ids)。

- `consistency_level: ConsistencyLevel`

    检查和删除行时的一致性保证。默认为 `Strong`。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `rls_principal: Option<String>`

    用于强制执行行级安全的主体名称。对启用了 RLS 的 Collection 发起请求时，除非设置了 `skip_rls`，否则此参数为必填项。

- `skip_rls: bool`

    请求是否显式绕过行级安全。默认为 `false`。

**返回类型：**

*Result\<DeleteResponse\>*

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

    分配给已变更行的主键。请参见 [Ids](./Vector-Ids)。

- `succeeded_indices()` (*&[u32]*) -

    成功的行索引。

- `failed_indices()` (*&[u32]*) -

    失败的行索引。

- `is_acknowledged()` (*bool*) -

    服务器是否已确认该变更。

- `insert_count()` (*i64*) -

    插入的行数。

- `delete_count()` (*i64*) -

    删除的行数。

- `upsert_count()` (*i64*) -

    执行 upsert 的行数。

- `timestamp()` (*u64*) -

    变更时间戳。

- `cost()` (*i64*) -

    服务器报告的执行开销。

</NextChannel>

<NextChannel action="include">

- `ids()` (*&Ids*)

    分配给已变更行的主键。请参见 [Ids](./Vector-Ids)。

- `succeeded_indices()` (*&[u32]*)

    成功的行索引。

- `failed_indices()` (*&[u32]*)

    失败的行索引。

- `is_acknowledged()` (*bool*)

    服务器是否已确认该变更。

- `insert_count()` (*i64*)

    插入的行数。

- `delete_count()` (*i64*)

    删除的行数。

- `upsert_count()` (*i64*)

    执行 upsert 的行数。

- `timestamp()` (*u64*)

    变更时间戳。

- `cost()` (*i64*)

    服务器报告的执行开销。

</NextChannel>

## 示例\{#example}

```rust
let request = DeleteRequest::builder()
    .collection_name("books")
    .filter("id in [1, 2, 3]")
    .build()?;
let resp = client.delete(request).await?;
```
