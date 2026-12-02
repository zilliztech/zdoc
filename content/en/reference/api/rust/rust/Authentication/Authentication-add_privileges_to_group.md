---
title: "add_privileges_to_group() | Rust"
slug: /rust/rust/Authentication-add_privileges_to_group
sidebar_label: "add_privileges_to_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Adds privileges to a privilege group. | Rust"
type: origin
token: shared-Authentication-add_privileges_to_group
displayed_sidebar: rustSidebar

---

# add_privileges_to_group()

Adds privileges to a privilege group.

```rust
pub async fn add_privileges_to_group(&self, request: AddPrivilegesToGroupRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = AddPrivilegesToGroupRequest::builder()
    .group_name("readers")
    .privileges(["Search", "Query"])
    .build()?;
```

**REQUEST FIELDS:**

- `group_name: String`

    Name of the privilege group to update. Required.

- `privileges: HashSet<String>`

    Privileges to add to the group. At least one non-empty privilege is required. Use `privilege()` to add one.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success; returns an `Error` on failure.

## Example\{#example}

```rust
let request = AddPrivilegesToGroupRequest::builder()
    .group_name("readers")
    .privilege("Search")
    .privilege("Query")
    .build()?;
client.add_privileges_to_group(request).await?;
```
