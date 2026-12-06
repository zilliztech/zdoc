---
title: "get_load_state() | Rust"
slug: /rust/rust/Collections-get_load_state
sidebar_label: "get_load_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションまたはパーティションのロード状態とロードの進行状況を返します。 | Rust"
type: origin
token: shared-Collections-get_load_state
displayed_sidebar: rustSidebar

---

# get_load_state()

コレクションまたはパーティションのロード状態とロードの進行状況を返します。

```rust
pub async fn get_load_state(&self, request: GetLoadStateRequest) -> Result<GetLoadStateResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetLoadStateRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    確認するコレクションの名前です。必須です。

- `partition_names: Vec<String>`

    ロード状態を確認するパーティションの名前です。追加するには `partition_name()` を使用します。

**戻り値の型：**

*Result\<GetLoadStateResponse\>*

**戻り値：**

対象のロード状態と進行状況を含む **GetLoadStateResponse** です。操作が失敗した場合は、`Error` を返します。

```rust
GetLoadStateResponse
    state() // -> LoadState
    progress() // -> i64
```

**メソッド：**

<NextChannel action="exclude">

- `state()` (*LoadState*) -

    コレクションまたはパーティションのロード状態です。

    この列挙型は、`GetLoadState()` によって返されるコレクションまたはパーティションのロード状態を表します。

    ```rust
    pub enum LoadState {
        NotExist,
        NotLoad,
        Loading,
        Loaded,
        Unknown,
    }
    ```

    **定数：**

    - **NotExist**

        コレクションがサーバー上に存在しません。これがデフォルトです。

    - **NotLoad**

        コレクションは存在しますが、そのデータはロードされていません。

    - **Loading**

        コレクションは現在ロード中です。

    - **Loaded**

        コレクションは完全にロードされ、クエリに使用できます。

    - **Unknown**

        ロード状態を特定できませんでした。

- `progress()` (*i64*) -

    ロードの進行状況をパーセンテージで表します。

</NextChannel>

<NextChannel action="include">

- `state()` (*LoadState*)

    コレクションまたはパーティションのロード状態です。

    この列挙型は、`GetLoadState()` によって返されるコレクションまたはパーティションのロード状態を表します。

    ```rust
    pub enum LoadState {
        NotExist,
        NotLoad,
        Loading,
        Loaded,
        Unknown,
    }
    ```

    **定数：**

    - **NotExist**

        コレクションがサーバー上に存在しません。これがデフォルトです。

    - **NotLoad**

        コレクションは存在しますが、そのデータはロードされていません。

    - **Loading**

        コレクションは現在ロード中です。

    - **Loaded**

        コレクションは完全にロードされ、クエリに使用できます。

    - **Unknown**

        ロード状態を特定できませんでした。

- `progress()` (*i64*)

    ロードの進行状況をパーセンテージで表します。

</NextChannel>

## 例\{#example}

```rust
let request = GetLoadStateRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.get_load_state(request).await?;
println!("state: {:?}, progress: {}", resp.state(), resp.progress());
```
