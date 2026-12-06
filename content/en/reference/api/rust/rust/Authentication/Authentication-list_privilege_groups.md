---
title: "list_privilege_groups() | Rust"
slug: /rust/rust/Authentication-list_privilege_groups
sidebar_label: "list_privilege_groups()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists privilege groups visible to the caller. | Rust"
type: origin
token: shared-Authentication-list_privilege_groups
displayed_sidebar: rustSidebar

---

# list_privilege_groups()

Lists privilege groups visible to the caller.

```rust
pub async fn list_privilege_groups(&self, request: ListPrivilegeGroupsRequest) -> Result<ListPrivilegeGroupsResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListPrivilegeGroupsRequest::builder()
    .build()?;
```

**REQUEST FIELDS:**

This request takes no fields.

**RETURN TYPE:**

*Result\<ListPrivilegeGroupsResponse\>*

**RETURNS:**

A **ListPrivilegeGroupsResponse** containing the privilege groups. Returns an `Error` if the operation fails.

```rust
ListPrivilegeGroupsResponse
    groups() // -> &[PrivilegeGroupInfo]
```

**METHODS:**

<NextChannel action="exclude">

- `groups()` (*&[PrivilegeGroupInfo]*) -

    The privilege groups defined in the cluster.

    - `get_group_name()` (*&str*) -

        The name of the privilege group.

    - `get_privileges()` (*&[String]*) -

        The privileges in the group.

</NextChannel>

<NextChannel action="include">

- `groups()` (*&[PrivilegeGroupInfo]*)

    The privilege groups defined in the cluster.

    - `get_group_name()` (*&str*)

        The name of the privilege group.

    - `get_privileges()` (*&[String]*)

        The privileges in the group.

</NextChannel>

## Example\{#example}

```rust
let request = ListPrivilegeGroupsRequest::builder().build()?;
let resp = client.list_privilege_groups(request).await?;
for group in resp.groups() {
    println!("{}: {:?}", group.get_group_name(), group.get_privileges());
}
```
