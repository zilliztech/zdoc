---
title: "drop_privilege_group() | Rust"
slug: /rust/rust/Authentication-drop_privilege_group
sidebar_label: "drop_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops a privilege group. | Rust"
type: origin
token: shared-Authentication-drop_privilege_group
displayed_sidebar: rustSidebar

---

# drop_privilege_group()

Drops a privilege group.

```rust
pub async fn drop_privilege_group(&self, request: DropPrivilegeGroupRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropPrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
```

**REQUEST FIELDS:**

- `group_name: String`

    Name of the privilege group to drop. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = DropPrivilegeGroupRequest::builder()
    .group_name("readers")
    .build()?;
client.drop_privilege_group(request).await?;
```
