---
title: "upsert() | Rust"
slug: /rust/rust/Vector-upsert
sidebar_label: "upsert()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在 Collection 中插入新 Entity，或更新其中的现有 Entity。 | Rust"
type: origin
token: shared-Vector-upsert
displayed_sidebar: rustSidebar

---

# upsert()

在 Collection 中插入新 Entity，或更新其中的现有 Entity。

```rust
pub async fn upsert(&self, request: UpsertRequest) -> Result<UpsertResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = UpsertRequest::builder()
    .insert(
        InsertRequest::builder()
            .collection_name("books")
            .rows(vec![EntityRow::from_iter([
                ("id".into(), json!(1)),
                ("title".into(), json!("Milvus")),
            ])])
            .build()?,
    )
    .partial_update(false)
    .build()?;
```

**请求字段：**

<NextChannel action="exclude">

- `insert: InsertRequest`

    承载 Collection 名称和 Entity 数据的 `InsertRequest`。必需。

- `partial_update: bool`

    upsert 是否应用部分更新。当任一字段操作使用非 `Replace` 的操作类型时，会隐式启用。

- `field_ops: Vec<FieldPartialUpdateOp>`

    在部分更新期间应用的逐字段操作，例如 `ArrayAppend` 或 `ArrayRemove`。每个操作都需要字段名称。使用 `add_field_op()` 添加一个操作。

    此结构体说明字段值在 upsert 期间的应用方式。`ArrayAppend` 和 `ArrayRemove` 仅适用于数组字段，并会为该请求隐式启用部分更新语义。这些数组操作需要 Milvus 2.6.17 或更高版本。`PathReplace` 会替换由 `path` 选定的值（在 Array 字段上为 `[index]`，在结构体字段上为 `[index][child]`），并需要设置 `path`。

    ```rust
    pub struct FieldPartialUpdateOp
    ```

    **参数：**

    - `field_name: String`

        要更新的字段名称。

    - `op_type: FieldPartialUpdateOpType`

        应用于字段的操作，可为 `Replace`、`ArrayAppend`、`ArrayRemove` 或 `PathReplace`。该值默认为 `Replace`。

    - `path: String`

        `PathReplace` 使用的替换路径：在 Array 字段上为 `[index]`，在结构体字段上为 `[index][child]`。

    **方法：**

    - `new()` - 创建一个使用 SDK 默认值初始化的值。
    - `field_name(value)` / `set_field_name(value)` / `get_field_name()` - 设置或返回字段名称。
    - `op_type(value)` / `set_op_type(value)` / `get_op_type()` - 设置或返回操作类型。
    - `path(value)` / `set_path(value)` / `get_path()` - 设置或返回替换路径。

    **FieldPartialUpdateOpType**

    定义在部分更新期间应用于现有字段的操作。

    ```rust
    pub enum FieldPartialUpdateOpType {
        Replace,
        ArrayAppend,
        ArrayRemove,
        PathReplace,
    }
    ```

    **常量：**

    - **Replace**

        覆盖现有字段值。这是默认操作。

    - **ArrayAppend**

        将提供的元素追加到现有数组字段。

    - **ArrayRemove**

        从现有数组字段中删除所提供元素的所有出现项。

    - **PathReplace**

        替换由 `path` 选定的现有值，例如 Array 字段上的 `[0]` 或结构体字段上的 `[0][child]`。需要设置 `path`。

- `rls_principal: Option<String>`

    用于强制执行行级安全的主体名称。除非设置了 `skip_rls`，否则对启用了 RLS 的 Collection 发起请求时必须提供。

- `skip_rls: bool`

    请求是否显式绕过行级安全。该值默认为 `false`。

</NextChannel>

<NextChannel action="include">

- `insert: InsertRequest`

    承载 Collection 名称和 Entity 数据的 `InsertRequest`。必需。

- `partial_update: bool`

    upsert 是否应用部分更新。当任一字段操作使用非 `Replace` 的操作类型时，会隐式启用。

- `field_ops: Vec<FieldPartialUpdateOp>`

    在部分更新期间应用的逐字段操作，例如 `ArrayAppend` 或 `ArrayRemove`。每个操作都需要字段名称。使用 `add_field_op()` 添加一个操作。

    此结构体说明字段值在 upsert 期间的应用方式。`ArrayAppend` 和 `ArrayRemove` 仅适用于数组字段，并会为该请求隐式启用部分更新语义。这些数组操作需要 Milvus 2.6.17 或更高版本。`PathReplace` 会替换由 `path` 选定的值（在 Array 字段上为 `[index]`，在结构体字段上为 `[index][child]`），并需要设置 `path`。

    ```rust
    pub struct FieldPartialUpdateOp
    ```

    **参数：**

    - `field_name: String`

        要更新的字段名称。

    - `op_type: FieldPartialUpdateOpType`

        应用于字段的操作，可为 `Replace`、`ArrayAppend`、`ArrayRemove` 或 `PathReplace`。该值默认为 `Replace`。

    - `path: String`

        `PathReplace` 使用的替换路径：在 Array 字段上为 `[index]`，在结构体字段上为 `[index][child]`。

    **方法：**

    - `new()`

        创建一个使用 SDK 默认值初始化的值。

    - `field_name(value)` / `set_field_name(value)` / `get_field_name()`

        设置或返回字段名称。

    - `op_type(value)` / `set_op_type(value)` / `get_op_type()`

        设置或返回操作类型。

    - `path(value)` / `set_path(value)` / `get_path()`

        设置或返回替换路径。

    **FieldPartialUpdateOpType**

    定义在部分更新期间应用于现有字段的操作。

    ```rust
    pub enum FieldPartialUpdateOpType {
        Replace,
        ArrayAppend,
        ArrayRemove,
        PathReplace,
    }
    ```

    **常量：**

    - **Replace**

        覆盖现有字段值。这是默认操作。

    - **ArrayAppend**

        将提供的元素追加到现有数组字段。

    - **ArrayRemove**

        从现有数组字段中删除所提供元素的所有出现项。

    - **PathReplace**

        替换由 `path` 选定的现有值，例如 Array 字段上的 `[0]` 或结构体字段上的 `[0][child]`。需要设置 `path`。

- `rls_principal: Option<String>`

    用于强制执行行级安全的主体名称。除非设置了 `skip_rls`，否则对启用了 RLS 的 Collection 发起请求时必须提供。

- `skip_rls: bool`

    请求是否显式绕过行级安全。该值默认为 `false`。

</NextChannel>

**返回类型：**

*Result\<UpsertResponse\>*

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

    服务器报告的执行成本。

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

    服务器报告的执行成本。

</NextChannel>

## 示例\{#example}

```rust
let request = UpsertRequest::builder()
    .insert(
        InsertRequest::builder()
            .collection_name("books")
            .rows(vec![EntityRow::from_iter([
                ("id".into(), json!(1)),
                ("title".into(), json!("Milvus")),
            ])])
            .build()?,
    )
    .build()?;
let resp = client.upsert(request).await?;
```
