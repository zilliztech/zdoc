---
title: "BoostRerank | Rust"
slug: /rust/rust/Function-BoostRerank
sidebar_label: "BoostRerank"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "提升满足过滤条件的匹配项的 Reranker。使用 `BoostRerank::new()` 构建它，并将其添加到传递给 search 的 `rerank(...)` 的 FunctionScore 中。它会解引用为 Function，因此所有 `Function` 成员均可用。 | Rust"
type: origin
token: shared-Function-BoostRerank
displayed_sidebar: rustSidebar

---

# BoostRerank

提升满足过滤条件的匹配项的 Reranker。使用 `BoostRerank::new()` 构建它，并将其添加到传递给 [search](./Vector-search) 的 `rerank(...)` 的 [FunctionScore](./Vector-FunctionScore) 中。它会解引用为 [Function](./Function-Function)，因此所有 `Function` 成员均可用。

```rust
pub struct BoostRerank
```

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `name(value)` - 设置名称并返回更新后的值。
- `filter(value)` - 设置提升后的匹配项必须满足的过滤表达式。
- `weight(value)` - 设置应用于匹配结果的提升权重。
- `random_score_field(value)` - 设置用于随机分数的字段。
- `random_score_seed(value)` - 设置随机分数的种子。
- `function(value)` / `set_function(value)` / `get_function()` - 设置或返回底层函数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `name(value)`

    设置名称并返回更新后的值。

- `filter(value)`

    设置提升后的匹配项必须满足的过滤表达式。

- `weight(value)`

    设置应用于匹配结果的提升权重。

- `random_score_field(value)`

    设置用于随机分数的字段。

- `random_score_seed(value)`

    设置随机分数的种子。

- `function(value)` / `set_function(value)` / `get_function()`

    设置或返回底层函数。

</NextChannel>

## 示例\{#example}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .rerank(
        FunctionScore::new().add_function(
            BoostRerank::new().filter("year > 1900").weight(2.0),
        ),
    )
    .limit(5)
    .build()?;
client.search(request).await?;
```
