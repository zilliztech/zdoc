---
title: "CompactionStateCode | Rust"
slug: /rust/rust/Management-CompactionStateCode
sidebar_label: "CompactionStateCode"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This enum represents the state of a compaction task, as returned by `GetCompactionState()` and `GetCompactionPlans()`. | Rust"
type: origin
token: shared-Management-CompactionStateCode
displayed_sidebar: rustSidebar

---

# CompactionStateCode

This enum represents the state of a compaction task, as returned by `GetCompactionState()` and `GetCompactionPlans()`.

```rust
pub enum CompactionStateCode {
    Unknown,
    Executing,
    Completed,
}
```

**Constants:**

- **Unknown**

    The compaction state is unknown. This is the default.

- **Executing**

    A compaction task is currently running.

- **Completed**

    A compaction task has completed.

## Example\{#example}

```rust
let resp = client.get_compaction_state(request).await?;
if resp.state() == CompactionStateCode::Completed {
    println!("compaction completed");
}
```
