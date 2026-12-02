---
title: "create_role() | Rust"
slug: /rust/rust/Authentication-create_role
sidebar_label: "create_role()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Creates a role that can receive privileges. | Rust"
type: origin
token: shared-Authentication-create_role
displayed_sidebar: rustSidebar

---

# create_role()

Creates a role that can receive privileges.

```rust
pub async fn create_role(&self, request: CreateRoleRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = CreateRoleRequest::builder()
    .role_name("analyst")
    .build()?;
```

**REQUEST FIELDS:**

- `role_name: String`

    Name of the role to create. Required.

- `description: String`

    Description of the role.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = CreateRoleRequest::builder()
    .role_name("analyst")
    .description("analytical queries")
    .build()?;
client.create_role(request).await?;
```
