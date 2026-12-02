---
title: "FunctionType | Rust"
slug: /rust/rust/Collections-FunctionType
sidebar_label: "FunctionType"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "指定 Collection 函数的类型。 | Rust"
type: origin
token: shared-Collections-FunctionType
displayed_sidebar: rustSidebar

---

# FunctionType

指定 Collection 函数的类型。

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

**常量：**

- **Unknown**

    未指定或无法识别的函数类型。这是默认值。

- **Bm25**

    BM25 排序函数，将输入文本字段转换为稀疏向量输出字段。

- **TextEmbedding**

    文本嵌入函数，将输入文本字段转换为稠密向量输出字段。

- **Rerank**

    重排序函数，对候选集应用已配置的重排序策略。

- **MinHash**

    MinHash 函数，将输入文本字段转换为二进制 MinHash 签名。

- **MolFingerprint**

    分子指纹函数，将输入 SMILES 字段转换为二进制指纹。

## 示例\{#example}

```rust
let function = Function::new()
    .name("bm25_title")
    .function_type(FunctionType::Bm25);
```
