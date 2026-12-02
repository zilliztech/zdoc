---
title: "revoke_role() | Rust"
slug: /rust/rust/Authentication-revoke_role
sidebar_label: "revoke_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Removes a role assignment from a user. | Rust"
type: origin
token: shared-Authentication-revoke_role
displayed_sidebar: rustSidebar

---

# revoke_role()

Removes a role assignment from a user.

```rust
pub async fn revoke_role(&self, request: RevokeRoleRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = RevokeRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
```

**REQUEST FIELDS:**

- `username: String`

    Name of the user to remove the role from. Required.

- `role_name: String`

    Name of the role to remove. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = RevokeRoleRequest::builder()
    .username("alice")
    .role_name("analyst")
    .build()?;
client.revoke_role(request).await?;
```
