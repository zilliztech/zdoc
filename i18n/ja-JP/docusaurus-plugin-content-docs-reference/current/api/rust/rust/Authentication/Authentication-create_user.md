---
title: "create_user() | Rust"
slug: /rust/rust/Authentication-create_user
sidebar_label: "create_user()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ユーザー名とパスワードを使用してユーザーアカウントを作成します。 | Rust"
type: origin
token: shared-Authentication-create_user
displayed_sidebar: rustSidebar

---

# create_user()

ユーザー名とパスワードを使用してユーザーアカウントを作成します。

```rust
pub async fn create_user(&self, request: CreateUserRequest) -> Result<()>
```

呼び出し元には、対応する管理者権限が必要です。Milvus は、認可が無効な状態でも RBAC 管理呼び出しを受け付けられます。デプロイメントで後続の操作に対して、その結果として付与される権限を適用する必要がある場合は、認可を有効にする必要があります。

## リクエスト構文\{#request-syntax}

```rust
let request = CreateUserRequest::builder()
    .username("alice")
    .password("Test1234!")
    .build()?;
```

**リクエストフィールド：**

- `username: String`

    作成するユーザーの名前です。必須です。

- `password: String`

    ユーザーのパスワードです。必須です。

- `description: Option<String>`

    ユーザーの説明です（省略可能）。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = CreateUserRequest::builder()
    .username("alice")
    .password("Test1234!")
    .description("data engineer")
    .build()?;
client.create_user(request).await?;
```
