---
title: "use_database() | Rust"
slug: /rust/rust/Database-use_database
sidebar_label: "use_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Selects the database used by subsequent operations on this client and its clones. | Rust"
type: origin
token: shared-Database-use_database
displayed_sidebar: rustSidebar

---

# use_database()

Selects the database used by subsequent operations on this client and its clones.

```rust
pub async fn use_database(&self, database: impl Into<String>) -> Result<()>
```

When switching to an explicitly named database, the target is first verified to exist via `describe_database`, and the switch fails with the server error when it does not. Passing an empty name resets the selection to the always-present `default` database without an extra RPC.

## Request Syntax\{#request-syntax}

```rust
client.use_database("my_database").await?;
```

**PARAMETERS:**

- `database: impl Into<String>`

    Name of the database to select. An empty value resets the selection to the `default` database.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## See also\{#see-also}

- `pub fn current_database(&self) -> String`

    Returns the database currently selected by this client.

## Example\{#example}

```rust
client.use_database("my_database").await?;
assert_eq!(client.current_database(), "my_database");
```
