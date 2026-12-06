---
title: "list_roles() | Rust"
slug: /rust/rust/Authentication-list_roles
sidebar_label: "list_roles()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "呼び出し元に表示されるロールを一覧表示します。 | Rust"
type: origin
token: shared-Authentication-list_roles
displayed_sidebar: rustSidebar

---

# list_roles()

呼び出し元に表示されるロールを一覧表示します。

```rust
pub async fn list_roles(&self, request: ListRolesRequest) -> Result<ListRolesResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListRolesRequest::builder()
    .build()?;
```

**リクエストフィールド：**

このリクエストにはフィールドがありません。

**戻り値の型：**

*Result\<ListRolesResponse\>*

**戻り値：**

ロールの名前を含む **ListRolesResponse** です。操作に失敗した場合は `Error` を返します。

```rust
ListRolesResponse
    role_names() // -> &[String]
```

**メソッド：**

<NextChannel action="exclude">

- `role_names()` (*&[String]*) -

    ロールの名前です。

</NextChannel>

<NextChannel action="include">

- `role_names()` (*&[String]*)

    ロールの名前です。

</NextChannel>

## 例\{#example}

```rust
let request = ListRolesRequest::builder().build()?;
let resp = client.list_roles(request).await?;
for name in resp.role_names() {
    println!("role: {name}");
}
```
