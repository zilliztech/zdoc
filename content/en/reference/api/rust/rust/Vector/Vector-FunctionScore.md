---
title: "FunctionScore | Rust"
slug: /rust/rust/Vector-FunctionScore
sidebar_label: "FunctionScore"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "A **FunctionScore** instance combines multiple **Function** instances in a configurable manner. It is used both as a V2 request input for single-vector search reranking and as a response domain object. | Rust"
type: origin
token: shared-Vector-FunctionScore
displayed_sidebar: rustSidebar

---

# FunctionScore

A **FunctionScore** instance combines multiple **[Function](./Function-Function)** instances in a configurable manner. It is used both as a V2 request input for single-vector search reranking and as a response domain object.

```rust
pub struct FunctionScore
```

**PARAMETERS:**

- `functions: Vec<Function>`

    The reranking functions applied to the candidate set. For single-vector search, add one or more function-based rankers such as [BoostRerank](./Function-BoostRerank), [DecayRerank](./Function-DecayRerank), or [ModelRerank](./Function-ModelRerank). See [Function](./Function-Function).

- `params: HashMap<String, serde_json::Value>`

    The combination settings for the reranking functions.

**METHODS:**

<NextChannel action="exclude">

- `new()` - Creates a value initialized with its SDK defaults.
- `functions(value)` / `set_functions(value)` / `get_functions()` - Sets or returns the functions.
- `add_function(value)` - Adds one function to the existing values.
- `params(value)` / `set_params(value)` / `get_params()` - Sets or returns the params.

</NextChannel>

<NextChannel action="include">

- `new()`

    Creates a value initialized with its SDK defaults.

- `functions(value)` / `set_functions(value)` / `get_functions()`

    Sets or returns the functions.

- `add_function(value)`

    Adds one function to the existing values.

- `params(value)` / `set_params(value)` / `get_params()`

    Sets or returns the params.

</NextChannel>

## Example\{#example}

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
