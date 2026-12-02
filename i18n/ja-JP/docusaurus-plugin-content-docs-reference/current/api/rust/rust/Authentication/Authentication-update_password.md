---
title: "update_password() | Rust"
slug: /rust/rust/Authentication-update_password
sidebar_label: "update_password()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存ユーザーのパスワードを変更します。 | Rust"
type: origin
token: shared-Authentication-update_password
displayed_sidebar: rustSidebar

---

# update_password()

既存ユーザーのパスワードを変更します。

```rust
pub async fn update_password(&self, request: UpdatePasswordRequest) -> Result<()>
```

リクエストで `reset_connection` を設定すると、クライアントは更新されたユーザー名/password の認証情報を使用して接続を再確立し、後続のリクエストが新しいパスワードで認証されるようにします。パスワードの変更は接続をリセットする前にサーバー側で適用されます。リセットに失敗した場合、返されるエラーには、パスワードは変更されたものの接続を再確立できなかったことが示されます。

## リクエスト構文\{#request-syntax}

```rust
let request = UpdatePasswordRequest::builder()
    .username("alice")
    .old_password("old_password")
    .new_password("new_password")
    .build()?;
```

**リクエストフィールド：**

- `username: String`

    パスワードを変更するユーザーの名前です。必須です。

- `old_password: String`

    ユーザーの現在のパスワードです。必須です。

- `new_password: String`

    ユーザーの新しいパスワードです。必須です。

- `description: Option<String>`

    ユーザーの説明です。省略可能です。

- `reset_connection: bool`

    パスワード更新後に新しい認証情報を使用して接続を再確立するかどうかを指定します。デフォルトは `false` です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = UpdatePasswordRequest::builder()
    .username("alice")
    .old_password("old_password")
    .new_password("new_password")
    .reset_connection(true)
    .build()?;
client.update_password(request).await?;
```
