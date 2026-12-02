---
title: "remove_privileges_from_group() | Rust"
slug: /rust/rust/Authentication-remove_privileges_from_group
sidebar_label: "remove_privileges_from_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Removes privileges from a privilege group. | Rust"
type: origin
token: shared-Authentication-remove_privileges_from_group
displayed_sidebar: rustSidebar

---

# remove_privileges_from_group()

Removes privileges from a privilege group.

```rust
pub async fn remove_privileges_from_group(&self, request: RemovePrivilegesFromGroupRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = RemovePrivilegesFromGroupRequest::builder()
    .group_name("readers")
    .privileges(["Query"])
    .build()?;
```

**REQUEST FIELDS:**

- `group_name: String`

    Name of the privilege group to update. Required.

- `privileges: HashSet<String>`

    Privileges to remove from the group. At least one non-empty privilege is required. Use `privilege()` to add one.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = RemovePrivilegesFromGroupRequest::builder()
    .group_name("readers")
    .privilege("Query")
    .build()?;
client.remove_privileges_from_group(request).await?;
```
