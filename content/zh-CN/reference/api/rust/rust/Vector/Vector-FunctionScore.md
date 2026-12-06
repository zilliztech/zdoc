---
title: "FunctionScore | Rust"
slug: /rust/rust/Vector-FunctionScore
sidebar_label: "FunctionScore"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**FunctionScore** 实例以可配置的方式组合多个 **Function** 实例。它既用作单向量搜索重排序的 V2 请求输入，也用作响应领域对象。 | Rust"
type: origin
token: shared-Vector-FunctionScore
displayed_sidebar: rustSidebar

---

# FunctionScore

**FunctionScore** 实例以可配置的方式组合多个 **[Function](./Function-Function)** 实例。它既用作单向量搜索重排序的 V2 请求输入，也用作响应领域对象。

```rust
pub struct FunctionScore
```

**参数：**

- `functions: Vec<Function>`

    应用于候选集的重排序函数。对于单向量搜索，请添加一个或多个基于函数的重排序器，例如 [BoostRerank](./Function-BoostRerank)、[DecayRerank](./Function-DecayRerank) 或 [ModelRerank](./Function-ModelRerank)。请参见 [Function](./Function-Function)。

- `params: HashMap<String, serde_json::Value>`

    重排序函数的组合设置。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个按其 SDK 默认值初始化的值。
- `functions(value)` / `set_functions(value)` / `get_functions()` - 设置或返回函数。
- `add_function(value)` - 向现有值中添加一个函数。
- `params(value)` / `set_params(value)` / `get_params()` - 设置或返回参数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个按其 SDK 默认值初始化的值。

- `functions(value)` / `set_functions(value)` / `get_functions()`

    设置或返回函数。

- `add_function(value)`

    向现有值中添加一个函数。

- `params(value)` / `set_params(value)` / `get_params()`

    设置或返回参数。

</NextChannel>

## 示例\{#example}

```rust
let score = FunctionScore::new()
    .add_function(boost_ranker);
let request = SearchRequest::builder()
    .collection_name("my_collection")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .rerank(score)
    .build()?;
```
