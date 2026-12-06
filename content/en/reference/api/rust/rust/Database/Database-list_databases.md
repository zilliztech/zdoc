---
title: "list_databases() | Rust"
slug: /rust/rust/Database-list_databases
sidebar_label: "list_databases()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists databases visible to the authenticated user. | Rust"
type: origin
token: shared-Database-list_databases
displayed_sidebar: rustSidebar

---

# list_databases()

Lists databases visible to the authenticated user.

```rust
pub async fn list_databases(&self, request: ListDatabasesRequest) -> Result<ListDatabasesResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListDatabasesRequest::builder()
    .build()?;
```

**REQUEST FIELDS:**

This request takes no fields.

**RETURN TYPE:**

*Result\<ListDatabasesResponse\>*

**RETURNS:**

A **ListDatabasesResponse** containing the names of the databases. Returns an `Error` if the operation fails.

```rust
ListDatabasesResponse
    database_names() // -> &[String]
```

**METHODS:**

<NextChannel action="exclude">

- `database_names()` (*&[String]*) -

    The names of the databases.

</NextChannel>

<NextChannel action="include">

- `database_names()` (*&[String]*)

    The names of the databases.

</NextChannel>

## Example\{#example}

```rust
let request = ListDatabasesRequest::builder().build()?;
let resp = client.list_databases(request).await?;
for name in resp.database_names() {
    println!("database: {name}");
}
```
