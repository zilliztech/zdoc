---
title: "describe_user() | Rust"
slug: /rust/rust/Authentication-describe_user
sidebar_label: "describe_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Retrieves a user and its role assignments. | Rust"
type: origin
token: shared-Authentication-describe_user
displayed_sidebar: rustSidebar

---

# describe_user()

Retrieves a user and its role assignments.

```rust
pub async fn describe_user(&self, request: DescribeUserRequest) -> Result<DescribeUserResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = DescribeUserRequest::builder()
    .username("alice")
    .build()?;
```

**REQUEST FIELDS:**

- `username: String`

    Name of the user to describe. Required.

- `include_roles: bool`

    Whether the response includes the roles assigned to the user. Defaults to `true`.

**RETURN TYPE:**

*Result\<DescribeUserResponse\>*

**RETURNS:**

A **DescribeUserResponse** containing the user descriptions. Returns an `Error` if the operation fails.

```rust
DescribeUserResponse
    users() // -> &[UserDescription]
```

**METHODS:**

<NextChannel action="exclude">

- `users()` (*&[UserDescription]*) -

    The user descriptions, including their roles and privileges.

    - `get_username()` (*&str*) -

        The name of the user.

    - `get_description()` (*&str*) -

        The description of the user.

    - `get_roles()` (*&[String]*) -

        The roles assigned to the user.

</NextChannel>

<NextChannel action="include">

- `users()` (*&[UserDescription]*)

    The user descriptions, including their roles and privileges.

    - `get_username()` (*&str*)

        The name of the user.

    - `get_description()` (*&str*)

        The description of the user.

    - `get_roles()` (*&[String]*)

        The roles assigned to the user.

</NextChannel>

## Example\{#example}

```rust
let request = DescribeUserRequest::builder()
    .username("alice")
    .build()?;
let resp = client.describe_user(request).await?;
for user in resp.users() {
    println!("{}: {:?}", user.get_username(), user.get_roles());
}
```
