---
title: "create_database() | Rust"
slug: /rust/rust/Database-create_database
sidebar_label: "create_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Creates a database in the connected Milvus instance. | Rust"
type: origin
token: shared-Database-create_database
displayed_sidebar: rustSidebar

---

# create_database()

Creates a database in the connected Milvus instance.

```rust
pub async fn create_database(&self, request: CreateDatabaseRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = CreateDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: String`

    Name of the database to create. Required.

- `properties: HashMap<String, String>`

    Properties of the database, for example `database.replica.number`. Optional.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = CreateDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
client.create_database(request).await?;
```
