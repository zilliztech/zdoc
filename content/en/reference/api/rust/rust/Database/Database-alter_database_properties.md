---
title: "alter_database_properties() | Rust"
slug: /rust/rust/Database-alter_database_properties
sidebar_label: "alter_database_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Updates mutable properties of a database. | Rust"
type: origin
token: shared-Database-alter_database_properties
displayed_sidebar: rustSidebar

---

# alter_database_properties()

Updates mutable properties of a database.

```rust
pub async fn alter_database_properties(&self, request: AlterDatabasePropertiesRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = AlterDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property("database.replica.number", "2")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: String`

    Name of the database to update. Required.

- `properties: HashMap<String, String>`

    Mutable properties to set on the database. At least one property is required. Use `property()` to add one.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = AlterDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property("database.replica.number", "2")
    .build()?;
client.alter_database_properties(request).await?;
```
