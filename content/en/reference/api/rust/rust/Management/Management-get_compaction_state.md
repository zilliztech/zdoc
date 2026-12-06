---
title: "get_compaction_state() | Rust"
slug: /rust/rust/Management-get_compaction_state
sidebar_label: "get_compaction_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Retrieves the state of a compaction action. | Rust"
type: origin
token: shared-Management-get_compaction_state
displayed_sidebar: rustSidebar

---

# get_compaction_state()

Retrieves the state of a compaction action.

```rust
pub async fn get_compaction_state(&self, request: GetCompactionStateRequest) -> Result<GetCompactionStateResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetCompactionStateRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
```

**REQUEST FIELDS:**

- `compaction_id: i64`

    Identifier of the compaction action, as returned by [Compact](./Management-compact). Must be greater than zero.

**RETURN TYPE:**

*Result\<GetCompactionStateResponse\>*

**RETURNS:**

A **GetCompactionStateResponse** containing the compaction state and plan counts. Returns an `Error` if the operation fails.

```rust
GetCompactionStateResponse
    state() // -> CompactionStateCode
    executing_plans() // -> i64
    timed_out_plans() // -> i64
    completed_plans() // -> i64
    failed_plans() // -> i64
```

**METHODS:**

<NextChannel action="exclude">

- `state()` (*CompactionStateCode*) -

    The state of the compaction action. See [CompactionStateCode](./Management-CompactionStateCode).

- `executing_plans()` (*i64*) -

    The number of compaction plans still executing.

- `timed_out_plans()` (*i64*) -

    The number of compaction plans that timed out.

- `completed_plans()` (*i64*) -

    The number of compaction plans completed.

- `failed_plans()` (*i64*) -

    The number of compaction plans that failed.

</NextChannel>

<NextChannel action="include">

- `state()` (*CompactionStateCode*)

    The state of the compaction action. See [CompactionStateCode](./Management-CompactionStateCode).

- `executing_plans()` (*i64*)

    The number of compaction plans still executing.

- `timed_out_plans()` (*i64*)

    The number of compaction plans that timed out.

- `completed_plans()` (*i64*)

    The number of compaction plans completed.

- `failed_plans()` (*i64*)

    The number of compaction plans that failed.

</NextChannel>

## Example\{#example}

```rust
let request = GetCompactionStateRequest::builder()
    .compaction_id(compaction_id)
    .build()?;
let resp = client.get_compaction_state(request).await?;
println!("state: {:?}, failed: {}", resp.state(), resp.failed_plans());
```
