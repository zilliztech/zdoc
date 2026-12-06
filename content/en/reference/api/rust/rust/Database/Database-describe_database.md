---
title: "describe_database() | Rust"
slug: /rust/rust/Database-describe_database
sidebar_label: "describe_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Retrieves a database's metadata and properties. | Rust"
type: origin
token: shared-Database-describe_database
displayed_sidebar: rustSidebar

---

# describe_database()

Retrieves a database's metadata and properties.

```rust
pub async fn describe_database(&self, request: DescribeDatabaseRequest) -> Result<DescribeDatabaseResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = DescribeDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: String`

    Name of the database to describe. Required.

**RETURN TYPE:**

*Result\<DescribeDatabaseResponse\>*

**RETURNS:**

A **DescribeDatabaseResponse** containing the database details. Returns an `Error` if the operation fails.

```rust
DescribeDatabaseResponse
    database_name() // -> &str
    database_id() // -> i64
    created_timestamp() // -> u64
    properties() // -> &HashMap<String, String>
```

**METHODS:**

<NextChannel action="exclude">

- `database_name()` (*&str*) -

    The name of the database.

- `database_id()` (*i64*) -

    The ID of the database.

- `created_timestamp()` (*u64*) -

    The timestamp when the database was created.

- `properties()` (*&HashMap&lt;String, String&gt;*) -

    The properties of the database.

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    The name of the database.

- `database_id()` (*i64*)

    The ID of the database.

- `created_timestamp()` (*u64*)

    The timestamp when the database was created.

- `properties()` (*&HashMap&lt;String, String&gt;*)

    The properties of the database.

</NextChannel>

## Example\{#example}

```rust
let request = DescribeDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
let resp = client.describe_database(request).await?;
println!("properties: {:?}", resp.properties());
```
