---
title: "get_flush_all_state() | Rust"
slug: /rust/rust/Management-get_flush_all_state
sidebar_label: "get_flush_all_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Retrieves the state of an earlier flush-all operation. | Rust"
type: origin
token: shared-Management-get_flush_all_state
displayed_sidebar: rustSidebar

---

# get_flush_all_state()

Retrieves the state of an earlier flush-all operation.

```rust
pub async fn get_flush_all_state(&self, request: GetFlushAllStateRequest) -> Result<GetFlushAllStateResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetFlushAllStateRequest::builder()
    .flush_all_timestamp(flush_all_ts)
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `flush_all_timestamp: u64`

    Timestamp returned by an earlier [FlushAll](./Management-flush_all) operation.

- `channel_timestamps: HashMap<String, u64>`

    Per-channel timestamps to query instead of the aggregate `flush_all_timestamp`.

**RETURN TYPE:**

*Result\<GetFlushAllStateResponse\>*

**RETURNS:**

A **GetFlushAllStateResponse** indicating whether all data has been flushed. Returns an `Error` if the operation fails.

```rust
GetFlushAllStateResponse
    is_flushed() // -> bool
```

**METHODS:**

<NextChannel action="exclude">

- `is_flushed()` (*bool*) -

    Whether all data has been flushed.

</NextChannel>

<NextChannel action="include">

- `is_flushed()` (*bool*)

    Whether all data has been flushed.

</NextChannel>

## Example\{#example}

```rust
let request = GetFlushAllStateRequest::builder()
    .flush_all_timestamp(flush_all_ts)
    .build()?;
let resp = client.get_flush_all_state(request).await?;
assert!(resp.is_flushed());
```
