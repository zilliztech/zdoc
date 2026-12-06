---
title: "check_health() | Rust"
slug: /rust/rust/Management-check_health
sidebar_label: "check_health()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Checks whether the connected Milvus server is healthy. | Rust"
type: origin
token: shared-Management-check_health
displayed_sidebar: rustSidebar

---

# check_health()

Checks whether the connected Milvus server is healthy.

```rust
pub async fn check_health(&self, request: CheckHealthRequest) -> Result<CheckHealthResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = CheckHealthRequest::builder()
    .build()?;
```

**REQUEST FIELDS:**

This request takes no fields.

**RETURN TYPE:**

*Result\<CheckHealthResponse\>*

**RETURNS:**

A **CheckHealthResponse** containing the server health and quota state. Returns an `Error` if the operation fails.

```rust
CheckHealthResponse
    is_healthy() // -> bool
    reasons() // -> &[String]
    quota_states() // -> &[String]
```

**METHODS:**

<NextChannel action="exclude">

- `is_healthy()` (*bool*) -

    Whether the server is healthy.

- `reasons()` (*&[String]*) -

    The health-check reasons, including any failures.

- `quota_states()` (*&[String]*) -

    The current quota states reported by the server.

</NextChannel>

<NextChannel action="include">

- `is_healthy()` (*bool*)

    Whether the server is healthy.

- `reasons()` (*&[String]*)

    The health-check reasons, including any failures.

- `quota_states()` (*&[String]*)

    The current quota states reported by the server.

</NextChannel>

## Example\{#example}

```rust
let request = CheckHealthRequest::builder().build()?;
let resp = client.check_health(request).await?;
assert!(resp.is_healthy());
```
