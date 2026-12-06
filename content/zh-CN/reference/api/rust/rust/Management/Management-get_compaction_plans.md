---
title: "get_compaction_plans() | Rust"
slug: /rust/rust/Management-get_compaction_plans
sidebar_label: "get_compaction_plans()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检索为 Compaction 操作生成的执行计划；当请求按 Collection 名称进行选择时，则检索仍为该 Collection 保留的所有 Compaction 任务。 | Rust"
type: origin
token: shared-Management-get_compaction_plans
displayed_sidebar: rustSidebar

---

# get_compaction_plans()

检索为 Compaction 操作生成的执行计划；当请求按 Collection 名称进行选择时，则检索仍为该 Collection 保留的所有 Compaction 任务。

```rust
pub async fn get_compaction_plans(&self, request: GetCompactionPlansRequest) -> Result<GetCompactionPlansResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetCompactionPlansRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。仅当 `collection_name` 选择保留任务时适用。

- `compaction_id: i64`

    Compaction 操作的标识符，由 [Compact](./Management-compact) 返回。未设置 `collection_name` 时，该值必须大于零。

- `collection_name: Option<String>`

    Collection 的名称，将返回该 Collection 保留的 Compaction 任务。设置后，它将替代 `compaction_id` 作为选择条件，且不得与非零的 `compaction_id` 组合使用。

**返回类型：**

*Result\<GetCompactionPlansResponse\>*

**返回：**

返回包含 Compaction 状态和合并计划的 **GetCompactionPlansResponse**。如果操作失败，则返回 `Error`。

```rust
GetCompactionPlansResponse
    compaction_id() // -> i64
    collection_name() // -> &str
    state() // -> CompactionStateCode
    merges() // -> &[CompactionMerge]
```

**方法：**

<NextChannel action="exclude">

- `compaction_id()` (*i64*) -

    从请求中回传的 Compaction ID。当按 Collection 名称选择保留任务时，该值为 `0`。

- `collection_name()` (*&str*) -

    用于选择保留任务的 Collection 名称；当请求选择一个 Compaction ID 时，该值为空字符串。

- `state()` (*CompactionStateCode*) -

    Compaction 操作的聚合状态。请参见 [CompactionStateCode](./Management-CompactionStateCode)。

- `merges()` (*&[CompactionMerge]*) -

    该操作生成的 Compaction 任务或合并计划。请参见 [CompactionMerge](./Management-CompactionMerge)。

</NextChannel>

<NextChannel action="include">

- `compaction_id()` (*i64*)

    从请求中回传的 Compaction ID。当按 Collection 名称选择保留任务时，该值为 `0`。

- `collection_name()` (*&str*)

    用于选择保留任务的 Collection 名称；当请求选择一个 Compaction ID 时，该值为空字符串。

- `state()` (*CompactionStateCode*)

    Compaction 操作的聚合状态。请参见 [CompactionStateCode](./Management-CompactionStateCode)。

- `merges()` (*&[CompactionMerge]*)

    该操作生成的 Compaction 任务或合并计划。请参见 [CompactionMerge](./Management-CompactionMerge)。

</NextChannel>

## 示例\{#example}

```rust
let request = GetCompactionPlansRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
let resp = client.get_compaction_plans(request).await?;
println!("merges: {}", resp.merges().len());
```
