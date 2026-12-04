---
title: "CacheConfig | Rust"
slug: /rust/rust/Client-CacheConfig
sidebar_label: "CacheConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロセス全体のスキーマキャッシュと最終 DML タイムスタンプキャッシュを調整するための静的エントリーポイントです。 | Rust"
type: origin
token: shared-Client-CacheConfig
sidebar_position: 10
keywords: 
  - CacheConfig
  - キャッシュ
  - 容量
  - set_capacity
  - get_capacity
  - スキーマキャッシュ
  - タイムスタンプキャッシュ
displayed_sidebar: rustSidebar

---

# CacheConfig

プロセス全体のスキーマキャッシュと最終 DML タイムスタンプキャッシュを調整するための静的エントリーポイントです。

```rust
use milvus::v2::CacheConfig;
```

両方のキャッシュは LRU によって上限が設けられており、キャッシュが設定済みの容量を超えると、最も長い間使用されていないエントリが削除されます。デフォルトは `DEFAULT_CAPACITY` エントリで、pymilvus と一致しています。Java および C++ SDK ではタイムスタンプキャッシュに上限が設けられていないため、この上限は意図的に pymilvus に合わせたものです。負荷の高いワークロードを実行する前に `set_capacity` を呼び出して上限を引き上げるか引き下げてください。現在のサイズを下回る値に縮小すると、エントリが直ちに削除されます。

タイムスタンプを破棄すると、クライアントの最終書き込み保証が失われます。そのコレクションでは、次回の DML で新しいタイムスタンプが記録されるまで、SESSION（およびデフォルト）整合性の読み取りが `ts=1` にフォールバックします。スキーマキャッシュとは異なり、破棄されたタイムスタンプはサーバーから再読み込みできないため、多数のコレクションにわたって SESSION 整合性に依存するアプリケーションでは、それに応じて `set_capacity` でキャッシュサイズを設定する必要があります。

**メソッド：**

- `DEFAULT_CAPACITY: usize`

    プロセス全体のスキーマキャッシュと最終 DML タイムスタンプキャッシュのデフォルト容量（エントリ数）です。デフォルトは `4096` です。

- `set_capacity(capacity: usize) -> Result<()>`

    プロセス全体のスキーマキャッシュと最終 DML タイムスタンプキャッシュの容量を設定します。2 つのサイズ変更は共有ロックの下でアトミックに実行されるため、同時に呼び出す複数の呼び出し元がキャッシュを異なる容量のままにすることを防げます。`capacity` がゼロの場合は検証 `Error` を返します。

- `get_capacity() -> usize`

    プロセス全体のスキーマキャッシュと最終 DML タイムスタンプキャッシュの容量を返します。両方のキャッシュは同じ最大エントリ数を共有します。

## 例\{#example}

```rust
use milvus::v2::prelude::*;

CacheConfig::set_capacity(8192)?;
assert_eq!(CacheConfig::get_capacity(), 8192);
```
