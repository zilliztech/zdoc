---
title: "create_alias() | Rust"
slug: /rust/rust/Collections-create_alias
sidebar_label: "create_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Creates an alias that can be used in query and search requests in place of a collection name. | Rust"
type: origin
token: shared-Collections-create_alias
displayed_sidebar: rustSidebar

---

# create_alias()

Creates an alias that can be used in query and search requests in place of a collection name.

```rust
pub async fn create_alias(&self, request: CreateAliasRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = CreateAliasRequest::builder()
    .collection_name("books")
    .alias("featured")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to alias. Required.

- `alias: String`

    The alias to create. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = CreateAliasRequest::builder()
    .collection_name("books")
    .alias("featured")
    .build()?;
client.create_alias(request).await?;
```
