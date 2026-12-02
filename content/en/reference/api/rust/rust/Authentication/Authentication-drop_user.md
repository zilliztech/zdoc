---
title: "drop_user() | Rust"
slug: /rust/rust/Authentication-drop_user
sidebar_label: "drop_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops a user account. | Rust"
type: origin
token: shared-Authentication-drop_user
displayed_sidebar: rustSidebar

---

# drop_user()

Drops a user account.

```rust
pub async fn drop_user(&self, request: DropUserRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropUserRequest::builder()
    .username("alice")
    .build()?;
```

**REQUEST FIELDS:**

- `username: String`

    Name of the user to drop. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = DropUserRequest::builder()
    .username("alice")
    .build()?;
client.drop_user(request).await?;
```
