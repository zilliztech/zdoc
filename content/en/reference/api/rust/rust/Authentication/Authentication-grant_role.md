---
title: "grant_role() | Rust"
slug: /rust/rust/Authentication-grant_role
sidebar_label: "grant_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Assigns a role to a user. | Rust"
type: origin
token: shared-Authentication-grant_role
displayed_sidebar: rustSidebar

---

# grant_role()

Assigns a role to a user.

```rust
pub async fn grant_role(&self, request: GrantRoleRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = GrantRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
```

**REQUEST FIELDS:**

- `username: String`

    Name of the user to assign the role to. Required.

- `role_name: String`

    Name of the role to assign. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = GrantRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
client.grant_role(request).await?;
```
