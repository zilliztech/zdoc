---
title: "grant_privilege() | Rust"
slug: /rust/rust/Authentication-grant_privilege
sidebar_label: "grant_privilege()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "リソースに対する権限をロールに付与します。 | Rust"
type: origin
token: shared-Authentication-grant_privilege
displayed_sidebar: rustSidebar

---

# grant_privilege()

リソースに対する権限をロールに付与します。

```rust
pub async fn grant_privilege(&self, request: GrantPrivilegeRequest) -> Result<()>
```

コレクションをスコープとする付与では、v2 権限 RPC を使用します。従来の `object_type`/`object_name` サーフェス（USER オブジェクトや明示的な GLOBAL スコープなど）で構成された付与では、v1 の `OperatePrivilege` RPC を使用します。この 2 つのサーフェスは相互に排他的です。

## リクエスト構文\{#request-syntax}

```rust
let request = GrantPrivilegeRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .collection_name("books")
    .privilege("Search")
    .build()?;
```

**リクエストフィールド：**

- `role_name: String`

    権限を受け取るロールの名前です。必須です。

- `database_name: String`

    対象リソースを所有するデータベースです。必須です。

- `collection_name: String`

    権限の適用対象となるコレクションの名前です。従来の `object_type`/`object_name` サーフェスを使用する場合を除き、必須です。

- `privilege: String`

    付与する権限の名前です（たとえば `Search`、`Query`、`Insert`）。必須です。

- `object_type: Option<String>`

    レガシー v1 オブジェクト型です（たとえば `User`、`Global`）。`object_name` とペアで指定する必要があります。`collection_name` とは相互に排他的です。

- `object_name: Option<String>`

    レガシー v1 オブジェクト名です。`object_type` とペアで指定する必要があります。`collection_name` とは相互に排他的です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = GrantPrivilegeRequest::builder()
    .role_name("analyst")
    .database_name("default")
    .collection_name("books")
    .privilege("Search")
    .build()?;
client.grant_privilege(request).await?;
```
