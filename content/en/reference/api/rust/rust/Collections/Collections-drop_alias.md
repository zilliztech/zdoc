---
title: "drop_alias() | Rust"
slug: /rust/rust/Collections-drop_alias
sidebar_label: "drop_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops an alias without dropping the underlying collection. | Rust"
type: origin
token: shared-Collections-drop_alias
displayed_sidebar: rustSidebar

---

# drop_alias()

Drops an alias without dropping the underlying collection.

```rust
pub async fn drop_alias(&self, request: DropAliasRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropAliasRequest::builder()
    .alias("featured")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `alias: String`

    The alias to drop. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = DropAliasRequest::builder()
    .alias("featured")
    .build()?;
client.drop_alias(request).await?;
```
