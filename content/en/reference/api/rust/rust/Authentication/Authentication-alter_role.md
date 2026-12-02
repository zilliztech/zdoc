---
title: "alter_role() | Rust"
slug: /rust/rust/Authentication-alter_role
sidebar_label: "alter_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Updates a role's mutable properties. | Rust"
type: origin
token: shared-Authentication-alter_role
displayed_sidebar: rustSidebar

---

# alter_role()

Updates a role's mutable properties.

```rust
pub async fn alter_role(&self, request: AlterRoleRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = AlterRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries, read-only")
    .build()?;
```

**REQUEST FIELDS:**

- `role_name: String`

    Name of the role to update. Required.

- `description: String`

    New description of the role.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = AlterRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries, read-only")
    .build()?;
client.alter_role(request).await?;
```
