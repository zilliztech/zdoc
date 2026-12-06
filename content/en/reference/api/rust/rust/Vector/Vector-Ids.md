---
title: "Ids | Rust"
slug: /rust/rust/Vector-Ids
sidebar_label: "Ids"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Primary-key values identifying the rows of a collection, used to target rows by ID in get, query, search, and delete operations. | Rust"
type: origin
token: shared-Vector-Ids
displayed_sidebar: rustSidebar

---

# Ids

Primary-key values identifying the rows of a collection, used to target rows by ID in get, query, search, and delete operations.

```rust
pub enum Ids {
    Int64(Vec<i64>),
    VarChar(Vec<String>),
}
```

**Constants:**

- **Int64(Vec\<i64\>)**

    Integer primary-key values.

- **VarChar(Vec\<String\>)**

    String primary-key values.

**METHODS:**

<NextChannel action="exclude">

- `len()` (*usize*) -

    Returns the number of IDs.

- `is_empty()` (*bool*) -

    Whether there are no IDs.

</NextChannel>

<NextChannel action="include">

- `len()` (*usize*)

    Returns the number of IDs.

- `is_empty()` (*bool*)

    Whether there are no IDs.

</NextChannel>

## Example\{#example}

```rust
let ids = Ids::Int64(vec![1, 2, 3]);
```
