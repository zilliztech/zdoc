---
title: "compact() | Rust"
slug: /rust/rust/Management-compact
sidebar_label: "compact()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションの Compaction アクションを開始します。 | Rust"
type: origin
token: shared-Management-compact
displayed_sidebar: rustSidebar

---

# compact()

コレクションの Compaction アクションを開始します。

```rust
pub async fn compact(&self, request: CompactRequest) -> Result<CompactResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CompactRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `collection_name: String`

    Compaction 対象のコレクション名です。必須です。

- `target_size: i64`

    Compaction 後のターゲットセグメントサイズで、`target_size_unit` で表されます。0 の場合は、サーバーがデフォルトのターゲットサイズを選択します。

- `target_size_unit: TargetSizeUnit`

    `target_size` の単位です。値は Milvus に送信される前に MB に変換されます。デフォルトは `TargetSizeUnit::MB` です。

    この列挙型は、`Compact()` における `target_size` パラメーターの単位を指定します。

    ```rust
    pub enum TargetSizeUnit {
        B,
        KB,
        MB,
        GB,
        TB,
        PB,
    }
    ```

    **定数：**

    - **B**

        バイト。

    - **KB**

        キロバイト。

    - **MB**

        メガバイト。

    - **GB**

        ギガバイト。

    - **TB**

        テラバイト。

    - **PB**

        ペタバイト。

- `clustering_compaction: bool`

    クラスタリング Compaction を実行するかどうかです。デフォルトは `false` です。

- `is_l0: bool`

    L0 Compaction を実行するかどうかです。デフォルトは `false` です。

**戻り値の型：**

*Result\<CompactResponse\>*

**戻り値：**

Compaction アクションの ID とプラン数を含む **CompactResponse** を返します。操作が失敗した場合は、`Error` を返します。

```rust
CompactResponse
    compaction_id() // -> i64
    plan_count() // -> i64
```

**メソッド：**

<NextChannel action="exclude">

- `compaction_id()` (*i64*) -

    Compaction アクションの ID です。

- `plan_count()` (*i64*) -

    生成された Compaction プランの数です。

</NextChannel>

<NextChannel action="include">

- `compaction_id()` (*i64*)

    Compaction アクションの ID です。

- `plan_count()` (*i64*)

    生成された Compaction プランの数です。

</NextChannel>

## 例\{#example}

```rust
let request = CompactRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.compact(request).await?;
println!("compaction_id: {}", resp.compaction_id());
```
