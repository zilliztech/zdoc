---
title: "get_flush_all_state() | Rust"
slug: /rust/rust/Management-get_flush_all_state
sidebar_label: "get_flush_all_state()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "以前の flush-all 操作の状態を取得します。 | Rust"
type: origin
token: shared-Management-get_flush_all_state
displayed_sidebar: rustSidebar

---

# get_flush_all_state()

以前の flush-all 操作の状態を取得します。

```rust
pub async fn get_flush_all_state(&self, request: GetFlushAllStateRequest) -> Result<GetFlushAllStateResponse>
```

## リクエスト構文\{#request-syntax}

```rust
let request = GetFlushAllStateRequest::builder()
    .flush_all_timestamp(flush_all_ts)
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトデータベースを使用します。

- `flush_all_timestamp: u64`

    以前の [FlushAll](./Management-flush_all) 操作で返されたタイムスタンプです。

- `channel_timestamps: HashMap<String, u64>`

    集計された `flush_all_timestamp` の代わりに問い合わせる、チャネルごとのタイムスタンプです。

**戻り値の型：**

*Result\<GetFlushAllStateResponse\>*

**戻り値：**

すべてのデータがフラッシュされたかどうかを示す **GetFlushAllStateResponse** です。操作が失敗した場合は `Error` を返します。

```rust
GetFlushAllStateResponse
    is_flushed() // -> bool
```

**メソッド：**

<NextChannel action="exclude">

- `is_flushed()` (*bool*) -

    すべてのデータがフラッシュされたかどうかを示します。

</NextChannel>

<NextChannel action="include">

- `is_flushed()` (*bool*)

    すべてのデータがフラッシュされたかどうかを示します。

</NextChannel>

## 例\{#example}

```rust
let request = GetFlushAllStateRequest::builder()
    .flush_all_timestamp(flush_all_ts)
    .build()?;
let resp = client.get_flush_all_state(request).await?;
assert!(resp.is_flushed());
```
