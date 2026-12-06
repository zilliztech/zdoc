---
title: "get_compaction_state() | Rust"
slug: /rust/rust/Management-get_compaction_state
sidebar_label: "get_compaction_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检索 Compaction 操作的状态。 | Rust"
type: origin
token: shared-Management-get_compaction_state
displayed_sidebar: rustSidebar

---

# get_compaction_state()

检索 Compaction 操作的状态。

```rust
pub async fn get_compaction_state(&self, request: GetCompactionStateRequest) -> Result<GetCompactionStateResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetCompactionStateRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
```

**请求字段：**

- `compaction_id: i64`

    Compaction 操作的标识符，由 [Compact](./Management-compact) 返回。该值必须大于零。

**返回类型：**

*Result\<GetCompactionStateResponse\>*

**返回：**

返回包含 Compaction 状态和计划数的 **GetCompactionStateResponse**。如果操作失败，则返回 `Error`。

```rust
GetCompactionStateResponse
    state() // -> CompactionStateCode
    executing_plans() // -> i64
    timed_out_plans() // -> i64
    completed_plans() // -> i64
    failed_plans() // -> i64
```

**方法：**

<NextChannel action="exclude">

- `state()` （*CompactionStateCode*） -

    Compaction 操作的状态。请参见 [CompactionStateCode](./Management-CompactionStateCode)。

- `executing_plans()` （*i64*） -

    仍在执行的 Compaction 计划数。

- `timed_out_plans()` （*i64*） -

    已超时的 Compaction 计划数。

- `completed_plans()` （*i64*） -

    已完成的 Compaction 计划数。

- `failed_plans()` （*i64*） -

    已失败的 Compaction 计划数。

</NextChannel>

<NextChannel action="include">

- `state()` (*CompactionStateCode*)

    Compaction 操作的状态。请参见 [CompactionStateCode](./Management-CompactionStateCode)。

- `executing_plans()` (*i64*)

    仍在执行的 Compaction 计划数。

- `timed_out_plans()` (*i64*)

    已超时的 Compaction 计划数。

- `completed_plans()` (*i64*)

    已完成的 Compaction 计划数。

- `failed_plans()` (*i64*)

    已失败的 Compaction 计划数。

</NextChannel>

## 示例\{#example}

```rust
let request = GetCompactionStateRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
let resp = client.get_compaction_state(request).await?;
println!("state: {:?}, failed: {}", resp.state(), resp.failed_plans());
```
