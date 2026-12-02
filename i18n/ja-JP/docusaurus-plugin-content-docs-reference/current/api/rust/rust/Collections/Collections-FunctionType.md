---
title: "FunctionType | Rust"
slug: /rust/rust/Collections-FunctionType
sidebar_label: "FunctionType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションの関数の型を指定します。 | Rust"
type: origin
token: shared-Collections-FunctionType
displayed_sidebar: rustSidebar

---

# FunctionType

コレクションの関数の型を指定します。

```rust
pub enum FunctionType {
    Unknown,
    Bm25,
    TextEmbedding,
    Rerank,
    MinHash,
    MolFingerprint,
}
```

**定数:**

- **Unknown**

    未指定または認識されない関数型です。これがデフォルトです。

- **Bm25**

    入力テキストフィールドをスパースベクトル出力フィールドに変換する BM25 ランキング関数です。

- **TextEmbedding**

    入力テキストフィールドを密ベクトル出力フィールドに変換するテキスト埋め込み関数です。

- **Rerank**

    設定された再ランキング戦略を候補セットに適用する再ランキング関数です。

- **MinHash**

    入力テキストフィールドをバイナリ MinHash シグネチャに変換する MinHash 関数です。

- **MolFingerprint**

    入力 SMILES フィールドをバイナリフィンガープリントに変換する分子フィンガープリント関数です。

## Example\{#example}

```rust
let function = Function::new()
    .name("bm25_title")
    .function_type(FunctionType::Bm25);
```
