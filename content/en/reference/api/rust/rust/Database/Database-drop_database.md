---
title: "drop_database() | Rust"
slug: /rust/rust/Database-drop_database
sidebar_label: "drop_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops a database and the resources owned by it according to server policy. | Rust"
type: origin
token: shared-Database-drop_database
displayed_sidebar: rustSidebar

---

# drop_database()

Drops a database and the resources owned by it according to server policy.

```rust
pub async fn drop_database(&self, request: DropDatabaseRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: String`

    Name of the database to drop. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = DropDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
client.drop_database(request).await?;
```
