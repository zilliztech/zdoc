---
title: "list_roles() | Rust"
slug: /rust/rust/Authentication-list_roles
sidebar_label: "list_roles()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists roles visible to the caller. | Rust"
type: origin
token: shared-Authentication-list_roles
displayed_sidebar: rustSidebar

---

# list_roles()

Lists roles visible to the caller.

```rust
pub async fn list_roles(&self, request: ListRolesRequest) -> Result<ListRolesResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListRolesRequest::builder()
    .build()?;
```

**REQUEST FIELDS:**

This request takes no fields.

**RETURN TYPE:**

*Result\<ListRolesResponse\>*

**RETURNS:**

A **ListRolesResponse** containing the names of the roles. Returns an `Error` if the operation fails.

```rust
ListRolesResponse
    role_names() // -> &[String]
```

**METHODS:**

<NextChannel action="exclude">

- `role_names()` (*&[String]*) -

    The names of the roles.

</NextChannel>

<NextChannel action="include">

- `role_names()` (*&[String]*)

    The names of the roles.

</NextChannel>

## Example\{#example}

```rust
let request = ListRolesRequest::builder().build()?;
let resp = client.list_roles(request).await?;
for name in resp.role_names() {
    println!("role: {name}");
}
```
