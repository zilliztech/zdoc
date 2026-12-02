---
title: "use_database() | Rust"
slug: /rust/rust/Database-use_database
sidebar_label: "use_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このクライアントおよびそのクローンで後続の操作に使用するデータベースを選択します。 | Rust"
type: origin
token: shared-Database-use_database
displayed_sidebar: rustSidebar

---

# use_database()

このクライアントおよびそのクローンで後続の操作に使用するデータベースを選択します。

```rust
pub async fn use_database(&self, database: impl Into<String>) -> Result<()>
```

明示的に名前を指定したデータベースに切り替える場合、`describe_database` を使用して対象のデータベースが存在することを最初に確認し、存在しない場合はサーバーエラーで切り替えが失敗します。空の名前を渡すと、追加の RPC を実行せずに、常に存在する `default` データベースに選択をリセットします。

## リクエスト構文\{#request-syntax}

```rust
client.use_database("my_database").await?;
```

**パラメーター:**

- `database: impl Into<String>`

    選択するデータベースの名前です。空の値を指定すると、選択を `default` データベースにリセットします。

**戻り値の型:**

*Result\<()\>*

**戻り値:**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 関連項目\{#see-also}

- `pub fn current_database(&self) -> String`

    このクライアントで現在選択されているデータベースを返します。

## 例\{#example}

```rust
client.use_database("my_database").await?;
assert_eq!(client.current_database(), "my_database");
```
