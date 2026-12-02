---
title: "drop_database_properties() | Rust"
slug: /rust/rust/Database-drop_database_properties
sidebar_label: "drop_database_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Removes the requested mutable database properties. | Rust"
type: origin
token: shared-Database-drop_database_properties
displayed_sidebar: rustSidebar

---

# drop_database_properties()

Removes the requested mutable database properties.

```rust
pub async fn drop_database_properties(&self, request: DropDatabasePropertiesRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property_keys(["test.one", "test.two"])
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: String`

    Name of the database to update. Required.

- `property_keys: HashSet<String>`

    Keys of the properties to remove. At least one property key is required. Use `property_key()` to add one.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = DropDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property_key("database.replica.number")
    .build()?;
client.drop_database_properties(request).await?;
```
