---
title: "list_users() | Rust"
slug: /rust/rust/Authentication-list_users
sidebar_label: "list_users()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists user accounts visible to the caller. | Rust"
type: origin
token: shared-Authentication-list_users
displayed_sidebar: rustSidebar

---

# list_users()

Lists user accounts visible to the caller.

```rust
pub async fn list_users(&self, request: ListUsersRequest) -> Result<ListUsersResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListUsersRequest::builder()
    .build()?;
```

**REQUEST FIELDS:**

This request takes no fields.

**RETURN TYPE:**

*Result\<ListUsersResponse\>*

**RETURNS:**

A **ListUsersResponse** containing the names of the users. Returns an `Error` if the operation fails.

```rust
ListUsersResponse
    usernames() // -> &[String]
```

**METHODS:**

<NextChannel action="exclude">

- `usernames()` (*&[String]*) -

    The names of the users.

</NextChannel>

<NextChannel action="include">

- `usernames()` (*&[String]*)

    The names of the users.

</NextChannel>

## Example\{#example}

```rust
let request = ListUsersRequest::builder().build()?;
let resp = client.list_users(request).await?;
for name in resp.usernames() {
    println!("user: {name}");
}
```
