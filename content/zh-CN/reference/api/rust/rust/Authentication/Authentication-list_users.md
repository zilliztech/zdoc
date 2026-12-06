---
title: "list_users() | Rust"
slug: /rust/rust/Authentication-list_users
sidebar_label: "list_users()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出对调用方可见的用户账户。 | Rust"
type: origin
token: shared-Authentication-list_users
displayed_sidebar: rustSidebar

---

# list_users()

列出对调用方可见的用户账户。

```rust
pub async fn list_users(&self, request: ListUsersRequest) -> Result<ListUsersResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListUsersRequest::builder()
    .build()?;
```

**请求字段：**

此请求不接受任何字段。

**返回类型：**

*Result\<ListUsersResponse\>*

**返回值：**

一个包含用户名称的 **ListUsersResponse**。如果操作失败，则返回 `Error`。

```rust
ListUsersResponse
    usernames() // -> &[String]
```

**方法：**

<NextChannel action="exclude">

- `usernames()` （*&[String]*） -

    用户的名称。

</NextChannel>

<NextChannel action="include">

- `usernames()` (*&[String]*)

    用户的名称。

</NextChannel>

## 示例\{#example}

```rust
let request = ListUsersRequest::builder().build()?;
let resp = client.list_users(request).await?;
for name in resp.usernames() {
    println!("user: {name}");
}
```
