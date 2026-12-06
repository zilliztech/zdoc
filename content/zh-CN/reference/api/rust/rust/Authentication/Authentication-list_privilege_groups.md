---
title: "list_privilege_groups() | Rust"
slug: /rust/rust/Authentication-list_privilege_groups
sidebar_label: "list_privilege_groups()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出对调用方可见的权限组。 | Rust"
type: origin
token: shared-Authentication-list_privilege_groups
displayed_sidebar: rustSidebar

---

# list_privilege_groups()

列出对调用方可见的权限组。

```rust
pub async fn list_privilege_groups(&self, request: ListPrivilegeGroupsRequest) -> Result<ListPrivilegeGroupsResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListPrivilegeGroupsRequest::builder()
    .build()?;
```

**请求字段：**

此请求不接受任何字段。

**返回类型：**

*Result\<ListPrivilegeGroupsResponse\>*

**返回：**

一个包含权限组的 **ListPrivilegeGroupsResponse**。如果操作失败，则返回 `Error`。

```rust
ListPrivilegeGroupsResponse
    groups() // -> &[PrivilegeGroupInfo]
```

**方法：**

<NextChannel action="exclude">

- `groups()`（*&[PrivilegeGroupInfo]*） -

    集群中定义的权限组。

    - `get_group_name()`（*&str*） -

        权限组的名称。

    - `get_privileges()`（*&[String]*） -

        组中的权限。

</NextChannel>

<NextChannel action="include">

- `groups()` (*&[PrivilegeGroupInfo]*)

    集群中定义的权限组。

    - `get_group_name()` (*&str*)

        权限组的名称。

    - `get_privileges()` (*&[String]*)

        组中的权限。

</NextChannel>

## 示例\{#example}

```rust
let request = ListPrivilegeGroupsRequest::builder().build()?;
let resp = client.list_privilege_groups(request).await?;
for group in resp.groups() {
    println!("{}: {:?}", group.get_group_name(), group.get_privileges());
}
```
