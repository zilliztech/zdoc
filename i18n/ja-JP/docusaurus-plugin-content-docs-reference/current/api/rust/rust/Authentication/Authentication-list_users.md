---
title: "list_users() | Rust"
slug: /rust/rust/Authentication-list_users
sidebar_label: "list_users()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "呼び出し元に表示されるユーザーアカウントを一覧表示します。 | Rust"
type: origin
token: shared-Authentication-list_users
displayed_sidebar: rustSidebar

---

# list_users()

呼び出し元に表示されるユーザーアカウントを一覧表示します。

```rust
pub async fn list_users(&self, request: ListUsersRequest) -> Result<ListUsersResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ListUsersRequest::builder()
    .build()?;
```

**リクエストフィールド：**

このリクエストはフィールドを受け取りません。

**戻り値の型：**

*Result\<ListUsersResponse\>*

**戻り値：**

ユーザー名を含む **ListUsersResponse** を返します。操作に失敗した場合は、`Error` を返します。

```rust
ListUsersResponse
    usernames() // -> &[String]
```

**メソッド：**

<NextChannel action="exclude">

- `usernames()` (*&[String]*) -

    ユーザー名です。

</NextChannel>

<NextChannel action="include">

- `usernames()` (*&[String]*)

    ユーザー名です。

</NextChannel>

## 例\{#example}

```rust
let request = ListUsersRequest::builder().build()?;
let resp = client.list_users(request).await?;
for name in resp.usernames() {
    println!("user: {name}");
}
```
