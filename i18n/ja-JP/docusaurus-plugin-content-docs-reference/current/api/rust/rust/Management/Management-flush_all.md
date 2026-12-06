---
title: "flush_all() | Rust"
slug: /rust/rust/Management-flush_all
sidebar_label: "flush_all()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "すべてのコレクションの保留中の挿入データを永続ストレージにフラッシュします。 | Rust"
type: origin
token: shared-Management-flush_all
displayed_sidebar: rustSidebar

---

# flush_all()

すべてのコレクションの保留中の挿入データを永続ストレージにフラッシュします。

```rust
pub async fn flush_all(&self, request: FlushAllRequest) -> Result<FlushAllResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = FlushAllRequest::builder()
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `wait_flushed_ms: i64`

    クラスター全体のフラッシュが完了するまでの最大待機時間です。0 の場合は無期限に待機し、負の値は無効です。

**戻り値の型：**

*Result\<FlushAllResponse\>*

**戻り値：**

flush-all タイムスタンプを含む **FlushAllResponse** です。操作が失敗した場合は `Error` を返します。

```rust
FlushAllResponse
    flush_all_timestamp() // -> u64
```

**メソッド：**

<NextChannel action="exclude">

- `flush_all_timestamp()` (*u64*) -

    flush-all 操作のタイムスタンプです。

</NextChannel>

<NextChannel action="include">

- `flush_all_timestamp()` (*u64*)

    flush-all 操作のタイムスタンプです。

</NextChannel>

## 例\{#example}

```rust
let request = FlushAllRequest::builder()
    .wait_flushed_ms(60_000)
    .build()?;
let resp = client.flush_all(request).await?;
println!("flush_all_ts: {}", resp.flush_all_timestamp());
```
