---
title: "FunctionChain | Rust"
slug: /rust/rust/Vector-FunctionChain
sidebar_label: "FunctionChain"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此结构体描述了一组应用于搜索结果的命名操作序列，并通过 `SearchRequestBuilder::function_chains` 将其附加到搜索请求。 | Rust"
type: origin
token: shared-Vector-FunctionChain
displayed_sidebar: rustSidebar

---

# FunctionChain

此结构体描述了一组应用于搜索结果的命名操作序列，并通过 `SearchRequestBuilder::function_chains` 将其附加到搜索请求。

```rust
pub struct FunctionChain
```

**参数：**

- `name: String`

    链的名称。

- `stage: FunctionChainStage`

    链的执行阶段。用于搜索时，该值不得为 `Unspecified`。

- `ops: Vec<FunctionChainOp>`

    链中的有序操作。必须包含至少一个操作。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `name(value)` / `set_name(value)` / `get_name()` - 设置或返回链的名称。
- `stage(value)` / `set_stage(value)` / `get_stage()` - 设置或返回执行阶段。
- `ops(value)` / `set_ops(value)` / `get_ops()` - 设置或返回有序操作。
- `add_op(op)` - 追加一个原始 `FunctionChainOp`，用于流式便捷方法未提供的操作，例如 `filter` 或 `merge`。
- `map(output, expr)` - 追加一个 `map` 操作，将表达式结果写入输出列。
- `sort(by, desc, tie_break_col)` - 追加一个按列执行的 `sort` 操作，可选择使用平局决胜列。
- `limit(limit, offset)` - 追加一个带可选偏移量的 `limit` 操作。
- `validate()` - 验证该链是否可以附加到搜索请求。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `name(value)` / `set_name(value)` / `get_name()`

    设置或返回链的名称。

- `stage(value)` / `set_stage(value)` / `get_stage()`

    设置或返回执行阶段。

- `ops(value)` / `set_ops(value)` / `get_ops()`

    设置或返回有序操作。

- `add_op(op)`

    追加一个原始 `FunctionChainOp`，用于流式便捷方法未提供的操作，例如 `filter` 或 `merge`。

- `map(output, expr)`

    追加一个 `map` 操作，将表达式结果写入输出列。

- `sort(by, desc, tie_break_col)`

    追加一个按列执行的 `sort` 操作，可选择使用平局决胜列。

- `limit(limit, offset)`

    追加一个带可选偏移量的 `limit` 操作。

- `validate()`

    验证该链是否可以附加到搜索请求。

</NextChannel>

## FunctionChainStage\{#functionchainstage}

定义链操作运行所处的生命周期阶段。

```rust
pub enum FunctionChainStage {
    Unspecified,
    Ingestion,
    PreProcess,
    L0Rerank,
    L1Rerank,
    L2Rerank,
    PostProcess,
}
```

**常量：**

- **Unspecified**

    未设置的阶段；也是默认值。搜索不支持该值。

- **Ingestion**

    数据摄取期间应用的阶段。

- **PreProcess**

    搜索前应用的阶段。

- **L0Rerank**

    第一级重排阶段。

- **L1Rerank**

    第二级重排阶段。

- **L2Rerank**

    第三级重排阶段。

- **PostProcess**

    搜索后应用的阶段。

## FunctionChainArg\{#functionchainarg}

定义传递给 map 阶段表达式的一个实参。

```rust
pub enum FunctionChainArg {
    Column(String),
    Literal(FunctionParamValue),
}
```

**常量：**

- **Column(String)**

    按名称引用输入列。

- **Literal(FunctionParamValue)**

    携带字面量参数值。

辅助函数 `col(name)` 构建一个 `FunctionChainArg::Column`。

## FunctionParamValue\{#functionparamvalue}

定义 map 阶段表达式接受的带类型参数值。

```rust
pub enum FunctionParamValue {
    Bool(bool),
    Int(i64),
    Double(f64),
    String(String),
    Bytes(Vec<u8>),
    Array(Vec<FunctionParamValue>),
    Object(HashMap<String, FunctionParamValue>),
}
```

**常量：**

- **Bool(bool)**

    布尔参数值。

- **Int(i64)**

    64 位整数参数值。

- **Double(f64)**

    浮点参数值。

- **String(String)**

    字符串参数值。

- **Bytes(Vec&lt;u8&gt;)**

    原始字节字符串参数值。

- **Array(Vec&lt;FunctionParamValue&gt;)**

    参数值数组，使用 `FunctionParamValue::array(...)` 构建。

- **Object(HashMap&lt;String, FunctionParamValue&gt;)**

    参数值映射，使用 `FunctionParamValue::object(...)` 构建。

`FunctionParamValue` 为布尔值、整数、浮点数、字符串、字节切片、数组和对象类型实现了 `From` 转换。

## FunctionChainExpr\{#functionchainexpr}

此结构体描述 `map` 操作使用的、包含实参和参数的命名表达式。

```rust
pub struct FunctionChainExpr
```

**参数：**

- `name: String`

    表达式的名称，例如 `num_combine`。

- `args: Vec<FunctionChainArg>`

    表达式的实参，可以是列引用或字面量。

- `params: HashMap<String, FunctionParamValue>`

    表达式的参数。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `name(value)` / `set_name(value)` - 设置表达式名称。
- `args(value)` / `set_args(value)` / `add_arg(value)` - 设置、返回或追加表达式实参。
- `params(value)` / `set_params(value)` / `add_param(key, value)` - 设置、返回或添加表达式参数。
- `get_name()` / `get_args()` / `get_params()` - 返回已配置的值。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `name(value)` / `set_name(value)`

    设置表达式名称。

- `args(value)` / `set_args(value)` / `add_arg(value)`

    设置、返回或追加表达式实参。

- `params(value)` / `set_params(value)` / `add_param(key, value)`

    设置、返回或添加表达式参数。

- `get_name()` / `get_args()` / `get_params()`

    返回已配置的值。

</NextChannel>

## FunctionChainOp\{#functionchainop}

此结构体描述函数链中的一个操作。

```rust
pub struct FunctionChainOp
```

**参数：**

- `op: String`

    操作名称，例如 `map`、`sort` 或 `limit`。

- `expr: Option<FunctionChainExpr>`

    附加到该操作的表达式，`map` 操作必须提供。

- `inputs: Vec<String>`

    该操作的输入列。

- `outputs: Vec<String>`

    该操作的输出列。

- `params: HashMap<String, FunctionParamValue>`

    操作参数。

**方法：**

<NextChannel action="exclude">

- `new()` - 创建一个使用其 SDK 默认值初始化的值。
- `op(value)` / `set_op(value)` / `get_op()` - 设置或返回操作名称。
- `expr(value)` / `set_expr(value)` / `get_expr()` - 设置或返回表达式。
- `inputs(value)` / `set_inputs(value)` / `add_input(value)` - 设置、返回或追加输入列。
- `outputs(value)` / `set_outputs(value)` / `add_output(value)` - 设置、返回或追加输出列。
- `params(value)` / `set_params(value)` / `add_param(key, value)` - 设置、返回或添加操作参数。

</NextChannel>

<NextChannel action="include">

- `new()`

    创建一个使用其 SDK 默认值初始化的值。

- `op(value)` / `set_op(value)` / `get_op()`

    设置或返回操作名称。

- `expr(value)` / `set_expr(value)` / `get_expr()`

    设置或返回表达式。

- `inputs(value)` / `set_inputs(value)` / `add_input(value)`

    设置、返回或追加输入列。

- `outputs(value)` / `set_outputs(value)` / `add_output(value)`

    设置、返回或追加输出列。

- `params(value)` / `set_params(value)` / `add_param(key, value)`

    设置、返回或添加操作参数。

</NextChannel>

## 示例\{#example}

```rust
let chain = FunctionChain::new()
    .name("post_process")
    .stage(FunctionChainStage::PostProcess)
    .map("score_boosted", FunctionChainExpr::new().name("num_combine").add_arg(col("score")).add_param("weight", 1.5))
    .limit(5, 0);
```
