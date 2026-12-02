---
title: "create_privilege_group() | Rust"
slug: /rust/rust/Authentication-create_privilege_group
sidebar_label: "create_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Creates a named group of privileges. | Rust"
type: origin
token: shared-Authentication-create_privilege_group
displayed_sidebar: rustSidebar

---

# create_privilege_group()

Creates a named group of privileges.

```rust
pub async fn create_privilege_group(&self, request: CreatePrivilegeGroupRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = CreatePrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
```

**REQUEST FIELDS:**

- `group_name: String`

    Name of the privilege group to create. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = CreatePrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
client.create_privilege_group(request).await?;
```
