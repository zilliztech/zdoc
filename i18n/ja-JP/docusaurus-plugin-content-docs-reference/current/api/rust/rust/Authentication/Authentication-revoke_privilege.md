---
title: "revoke_privilege() | Rust"
slug: /rust/rust/Authentication-revoke_privilege
sidebar_label: "revoke_privilege()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ロールから権限を取り消します。 | Rust"
type: origin
token: shared-Authentication-revoke_privilege
displayed_sidebar: rustSidebar

---

# revoke_privilege()

ロールから権限を取り消します。

```rust
pub async fn revoke_privilege(&self, request: RevokePrivilegeRequest) -> Result<()>
```

コレクションを対象とする権限の取り消しでは、v2 権限 RPC を使用します。レガシーの `object_type`/`object_name` サーフェスで構成された取り消しでは、v1 `OperatePrivilege` RPC を使用します。これら 2 つのサーフェスは相互に排他的です。

## リクエスト構文\{#request-syntax}

```rust
let request = RevokePrivilegeRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .collection_name("books")
    .privilege("Search")
    .build()?;
```

**リクエストフィールド：**

- `role_name: String`

    権限を失うロールの名前です。必須です。

- `database_name: String`

    対象リソースを所有するデータベースです。必須です。

- `collection_name: String`

    権限を適用するコレクションの名前です。レガシーの `object_type`/`object_name` サーフェスを使用する場合を除き、必須です。

- `privilege: String`

    取り消す権限の名前です（`Search`、`Query`、`Insert` など）。必須です。

- `object_type: Option<String>`

    レガシー v1 のオブジェクトタイプです（`User`、`Global` など）。`object_name` と組み合わせる必要があります。`collection_name` とは相互に排他的です。

- `object_name: Option<String>`

    レガシー v1 のオブジェクト名です。`object_type` と組み合わせる必要があります。`collection_name` とは相互に排他的です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = RevokePrivilegeRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .collection_name("books")
    .privilege("Search")
    .build()?;
client.revoke_privilege(request).await?;
```
