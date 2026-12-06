---
title: "describe_user() | Rust"
slug: /rust/rust/Authentication-describe_user
sidebar_label: "describe_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ユーザーとそのロール割り当てを取得します。 | Rust"
type: origin
token: shared-Authentication-describe_user
displayed_sidebar: rustSidebar

---

# describe_user()

ユーザーとそのロール割り当てを取得します。

```rust
pub async fn describe_user(&self, request: DescribeUserRequest) -> Result<DescribeUserResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DescribeUserRequest::builder()
    .username("alice")
    .build()?;
```

**リクエストフィールド：**

- `username: String`

    取得対象のユーザーの名前です。必須です。

- `include_roles: bool`

    レスポンスに、ユーザーに割り当てられたロールを含めるかどうかです。デフォルトは `true` です。

**戻り値の型：**

*Result\<DescribeUserResponse\>*

**戻り値：**

ユーザーの詳細を含む **DescribeUserResponse** を返します。操作に失敗した場合は、`Error` を返します。

```rust
DescribeUserResponse
    users() // -> &[UserDescription]
```

**メソッド：**

<NextChannel action="exclude">

- `users()` (*&[UserDescription]*) -

    ロールと権限を含むユーザーの詳細です。

    - `get_username()` (*&str*) -

        ユーザーの名前です。

    - `get_description()` (*&str*) -

        ユーザーの説明です。

    - `get_roles()` (*&[String]*) -

        ユーザーに割り当てられたロールです。

</NextChannel>

<NextChannel action="include">

- `users()` (*&[UserDescription]*)

    ロールと権限を含むユーザーの詳細です。

    - `get_username()` (*&str*)

        ユーザーの名前です。

    - `get_description()` (*&str*)

        ユーザーの説明です。

    - `get_roles()` (*&[String]*)

        ユーザーに割り当てられたロールです。

</NextChannel>

## 例\{#example}

```rust
let request = DescribeUserRequest::builder()
    .username("alice")
    .build()?;
let resp = client.describe_user(request).await?;
for user in resp.users() {
    println!("{}: {:?}", user.get_username(), user.get_roles());
}
```
