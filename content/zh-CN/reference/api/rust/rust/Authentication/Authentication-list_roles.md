---
title: "list_roles() | Rust"
slug: /rust/rust/Authentication-list_roles
sidebar_label: "list_roles()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出对调用方可见的角色。 | Rust"
type: origin
token: shared-Authentication-list_roles
displayed_sidebar: rustSidebar

---

# list_roles()

列出对调用方可见的角色。

```rust
pub async fn list_roles(&self, request: ListRolesRequest) -> Result<ListRolesResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListRolesRequest::builder()
    .build()?;
```

**请求字段：**

此请求不包含任何字段。

**返回类型：**

*Result\<ListRolesResponse\>*

**返回：**

一个包含角色名称的 **ListRolesResponse**。如果操作失败，则返回 `Error`。

```rust
ListRolesResponse
    role_names() // -> &[String]
```

**方法：**

<NextChannel action="exclude">

- `role_names()` （*&[String]*） -

    角色的名称。

</NextChannel>

<NextChannel action="include">

- `role_names()` (*&[String]*)

    角色的名称。

</NextChannel>

## 示例\{#example}

```rust
let request = ListRolesRequest::builder().build()?;
let resp = client.list_roles(request).await?;
for name in resp.role_names() {
    println!("role: {name}");
}
```
