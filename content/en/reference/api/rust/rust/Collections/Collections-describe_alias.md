---
title: "describe_alias() | Rust"
slug: /rust/rust/Collections-describe_alias
sidebar_label: "describe_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Resolves an alias to its database and canonical collection name. | Rust"
type: origin
token: shared-Collections-describe_alias
displayed_sidebar: rustSidebar

---

# describe_alias()

Resolves an alias to its database and canonical collection name.

```rust
pub async fn describe_alias(&self, request: DescribeAliasRequest) -> Result<DescribeAliasResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = DescribeAliasRequest::builder()
    .alias("featured")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `alias: String`

    The alias to resolve. Required.

**RETURN TYPE:**

*Result\<DescribeAliasResponse\>*

**RETURNS:**

A **DescribeAliasResponse** containing the collection the alias points to. Returns an `Error` if the operation fails.

```rust
DescribeAliasResponse
    database_name() // -> &str
    alias() // -> &str
    collection_name() // -> &str
```

**METHODS:**

<NextChannel action="exclude">

- `database_name()` (*&str*) -

    The database that holds the alias.

- `alias()` (*&str*) -

    The alias name.

- `collection_name()` (*&str*) -

    The collection the alias points to.

</NextChannel>

<NextChannel action="include">

- `database_name()` (*&str*)

    The database that holds the alias.

- `alias()` (*&str*)

    The alias name.

- `collection_name()` (*&str*)

    The collection the alias points to.

</NextChannel>

## Example\{#example}

```rust
let request = DescribeAliasRequest::builder()
    .alias("featured")
    .build()?;
let resp = client.describe_alias(request).await?;
println!("alias {} -> {}", resp.alias(), resp.collection_name());
```
