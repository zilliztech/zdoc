---
title: "drop_user() | Rust"
slug: /rust/rust/Authentication-drop_user
sidebar_label: "drop_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ユーザーアカウントを削除します。 | Rust"
type: origin
token: shared-Authentication-drop_user
displayed_sidebar: rustSidebar

---

# drop_user()

ユーザーアカウントを削除します。

```rust
pub async fn drop_user(&self, request: DropUserRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropUserRequest::builder()
    .username("alice")
    .build()?;
```

**リクエストフィールド:**

- `username: String`

    削除するユーザーの名前です。必須です。

**戻り値の型:**

*Result\<()\>*

**戻り値:**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropUserRequest::builder()
    .username("alice")
    .build()?;
client.drop_user(request).await?;
```
