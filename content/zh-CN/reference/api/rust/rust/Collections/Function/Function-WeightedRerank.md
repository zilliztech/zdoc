---
title: "WeightedRerank | Rust"
slug: /rust/rust/Function-WeightedRerank
sidebar_label: "WeightedRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "由 hybrid_search 使用以合并多个子搜索结果的加权分数重排序配置。它会解引用为 Function，因此可以使用 `Function` 的所有成员。 | Rust"
type: origin
token: shared-Function-WeightedRerank
displayed_sidebar: rustSidebar

---

# WeightedRerank

由 [hybrid_search](./Vector-hybrid_search) 使用以合并多个子搜索结果的加权分数重排序配置。它会解引用为 [Function](./Function-Function)，因此可以使用 `Function` 的所有成员。

```rust
pub struct WeightedRerank
```

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用 SDK 默认值初始化（即权重为空的加权重排序器）的值。
- `weights(value)` - 设置每个子请求的权重，并返回更新后的值。
- `function(value)` / `set_function(value)` / `get_function()` - 设置或返回底层函数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用 SDK 默认值初始化（即权重为空的加权重排序器）的值。

- `weights(value)`

    设置每个子请求的权重，并返回更新后的值。

- `function(value)` / `set_function(value)` / `get_function()`

    设置或返回底层函数。

</NextChannel>

## 示例\{#example}

```rust
let request = HybridSearchRequest::builder()
    .collection_name("books")
    .sub_requests(vec![
        SubSearchRequest::builder()
            .vector_field("embedding")
            .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
            .build()?,
        SubSearchRequest::builder()
            .vector_field("sparse_vector")
            .vectors(SearchVectors::SparseFloat(vec![]))
            .build()?,
    ])
    .rerank(WeightedRerank::new().weights(vec![0.5, 0.5]))
    .limit(5)
    .build()?;
client.hybrid_search(request).await?;
```
