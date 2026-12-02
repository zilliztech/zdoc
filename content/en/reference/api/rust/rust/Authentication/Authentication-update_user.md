---
title: "update_user() | Rust"
slug: /rust/rust/Authentication-update_user
sidebar_label: "update_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Updates mutable properties of a user account. | Rust"
type: origin
token: shared-Authentication-update_user
displayed_sidebar: rustSidebar

---

# update_user()

Updates mutable properties of a user account.

```rust
pub async fn update_user(&self, request: UpdateUserRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = UpdateUserRequest::builder()
    .username("alice")
    .description("data engineer")
    .build()?;
```

**REQUEST FIELDS:**

- `username: String`

    Name of the user to update. Required.

- `description: String`

    New description of the user.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = UpdateUserRequest::builder()
    .username("alice")
    .description("data engineer")
    .build()?;
client.update_user(request).await?;
```
