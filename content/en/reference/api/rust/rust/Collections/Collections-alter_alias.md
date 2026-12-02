---
title: "alter_alias() | Rust"
slug: /rust/rust/Collections-alter_alias
sidebar_label: "alter_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Repoints an alias from its current collection to another collection. | Rust"
type: origin
token: shared-Collections-alter_alias
displayed_sidebar: rustSidebar

---

# alter_alias()

Repoints an alias from its current collection to another collection.

```rust
pub async fn alter_alias(&self, request: AlterAliasRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = AlterAliasRequest::builder()
    .collection_name("archive")
    .alias("featured")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection the alias should now point to. Required.

- `alias: String`

    The alias to repoint. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = AlterAliasRequest::builder()
    .collection_name("archive")
    .alias("featured")
    .build()?;
client.alter_alias(request).await?;
```
