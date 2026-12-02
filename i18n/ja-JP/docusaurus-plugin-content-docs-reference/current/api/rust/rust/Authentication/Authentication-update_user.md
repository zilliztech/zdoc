---
title: "update_user() | Rust"
slug: /rust/rust/Authentication-update_user
sidebar_label: "update_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ユーザーアカウントの変更可能なプロパティを更新します。 | Rust"
type: origin
token: shared-Authentication-update_user
displayed_sidebar: rustSidebar

---

# update_user()

ユーザーアカウントの変更可能なプロパティを更新します。

```rust
pub async fn update_user(&self, request: UpdateUserRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = UpdateUserRequest::builder()
    .username("alice")
    .description("data engineer")
    .build()?;
```

**リクエストフィールド：**

- `username: String`

    更新するユーザーの名前です。必須です。

- `description: String`

    ユーザーの新しい説明です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = UpdateUserRequest::builder()
    .username("alice")
    .description("data engineer")
    .build()?;
client.update_user(request).await?;
```
