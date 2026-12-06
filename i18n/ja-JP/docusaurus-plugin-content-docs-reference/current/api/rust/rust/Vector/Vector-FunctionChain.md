---
title: "FunctionChain | Rust"
slug: /rust/rust/Vector-FunctionChain
sidebar_label: "FunctionChain"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この構造体は、検索結果に適用される一連の名前付き操作を表し、`SearchRequestBuilder::function_chains` を通じて検索リクエストに添付されます。 | Rust"
type: origin
token: shared-Vector-FunctionChain
displayed_sidebar: rustSidebar

---

# FunctionChain

この構造体は、検索結果に適用される一連の名前付き操作を表し、`SearchRequestBuilder::function_chains` を通じて検索リクエストに添付されます。

```rust
pub struct FunctionChain
```

**パラメーター:**

- `name: String`

    チェーンの名前です。

- `stage: FunctionChainStage`

    チェーンの実行ステージです。検索に使用する場合、`Unspecified` にすることはできません。

- `ops: Vec<FunctionChainOp>`

    チェーン内の順序付けられた操作です。少なくとも 1つの操作を含める必要があります。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `name(value)` / `set_name(value)` / `get_name()` - チェーン名を設定または返します。
- `stage(value)` / `set_stage(value)` / `get_stage()` - 実行ステージを設定または返します。
- `ops(value)` / `set_ops(value)` / `get_ops()` - 順序付けられた操作を設定または返します。
- `add_op(op)` - `filter` や `merge` など、流暢な便利メソッドでは公開されていない操作用に、生の `FunctionChainOp` を追加します。
- `map(output, expr)` - 式の結果を出力列に書き込む `map` 操作を追加します。
- `sort(by, desc, tie_break_col)` - 列による `sort` 操作を追加します。タイブレーク列はオプションです。
- `limit(limit, offset)` - オプションのオフセットを指定して `limit` 操作を追加します。
- `validate()` - チェーンを検索リクエストに添付できることを検証します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `name(value)` / `set_name(value)` / `get_name()`

    チェーン名を設定または返します。

- `stage(value)` / `set_stage(value)` / `get_stage()`

    実行ステージを設定または返します。

- `ops(value)` / `set_ops(value)` / `get_ops()`

    順序付けられた操作を設定または返します。

- `add_op(op)`

    `filter` や `merge` など、流暢な便利メソッドでは公開されていない操作用に、生の `FunctionChainOp` を追加します。

- `map(output, expr)`

    式の結果を出力列に書き込む `map` 操作を追加します。

- `sort(by, desc, tie_break_col)`

    列による `sort` 操作を追加します。タイブレーク列はオプションです。

- `limit(limit, offset)`

    オプションのオフセットを指定して `limit` 操作を追加します。

- `validate()`

    チェーンを検索リクエストに添付できることを検証します。

</NextChannel>

## FunctionChainStage\{#functionchainstage}

チェーン操作を実行するライフサイクルステージを定義します。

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

**定数:**

- **Unspecified**

    未設定のステージです。デフォルトです。検索ではサポートされていません。

- **Ingestion**

    データの取り込み中に適用されるステージです。

- **PreProcess**

    検索前に適用されるステージです。

- **L0Rerank**

    第 1 レベルのリランクステージです。

- **L1Rerank**

    第 2 レベルのリランクステージです。

- **L2Rerank**

    第 3 レベルのリランクステージです。

- **PostProcess**

    検索後に適用されるステージです。

## FunctionChainArg\{#functionchainarg}

map ステージの式に渡される 1つの引数を定義します。

```rust
pub enum FunctionChainArg {
    Column(String),
    Literal(FunctionParamValue),
}
```

**定数:**

- **Column(String)**

    名前で入力列を参照します。

- **Literal(FunctionParamValue)**

    リテラルのパラメーター値を保持します。

ヘルパー関数 `col(name)` は `FunctionChainArg::Column` を構築します。

## FunctionParamValue\{#functionparamvalue}

map ステージの式で受け入れられる型付きパラメーター値を定義します。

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

**定数:**

- **Bool(bool)**

    ブール値のパラメーター値です。

- **Int(i64)**

    64 ビット整数のパラメーター値です。

- **Double(f64)**

    浮動小数点数のパラメーター値です。

- **String(String)**

    文字列のパラメーター値です。

- **Bytes(Vec&lt;u8&gt;)**

    生のバイト文字列のパラメーター値です。

- **Array(Vec&lt;FunctionParamValue&gt;)**

    パラメーター値の配列で、`FunctionParamValue::array(...)` を使用して構築します。

- **Object(HashMap&lt;String, FunctionParamValue&gt;)**

    パラメーター値のマップで、`FunctionParamValue::object(...)` を使用して構築します。

`FunctionParamValue` は、bool、整数、浮動小数点数、文字列、バイトスライス、配列、オブジェクト型に対する `From` 変換を実装します。

## FunctionChainExpr\{#functionchainexpr}

この構造体は、`map` 操作で使用される引数とパラメーターを持つ名前付き式を表します。

```rust
pub struct FunctionChainExpr
```

**パラメーター:**

- `name: String`

    式の名前です。たとえば、`num_combine` です。

- `args: Vec<FunctionChainArg>`

    式の引数です。列参照またはリテラルのいずれかです。

- `params: HashMap<String, FunctionParamValue>`

    式のパラメーターです。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `name(value)` / `set_name(value)` - 式の名前を設定します。
- `args(value)` / `set_args(value)` / `add_arg(value)` - 式の引数を設定、返却、または追加します。
- `params(value)` / `set_params(value)` / `add_param(key, value)` - 式のパラメーターを設定、返却、または追加します。
- `get_name()` / `get_args()` / `get_params()` - 設定された値を返します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `name(value)` / `set_name(value)`

    式の名前を設定します。

- `args(value)` / `set_args(value)` / `add_arg(value)`

    式の引数を設定、返却、または追加します。

- `params(value)` / `set_params(value)` / `add_param(key, value)`

    式のパラメーターを設定、返却、または追加します。

- `get_name()` / `get_args()` / `get_params()`

    設定された値を返します。

</NextChannel>

## FunctionChainOp\{#functionchainop}

この構造体は、関数チェーン内の 1つの操作を表します。

```rust
pub struct FunctionChainOp
```

**パラメーター:**

- `op: String`

    操作名です。たとえば、`map`、`sort`、`limit` などです。

- `expr: Option<FunctionChainExpr>`

    操作に添付される式です。`map` では必須です。

- `inputs: Vec<String>`

    操作の入力列です。

- `outputs: Vec<String>`

    操作の出力列です。

- `params: HashMap<String, FunctionParamValue>`

    操作のパラメーターです。

**メソッド:**

<NextChannel action="exclude">

- `new()` - SDK のデフォルト値で初期化された値を作成します。
- `op(value)` / `set_op(value)` / `get_op()` - 操作名を設定または返します。
- `expr(value)` / `set_expr(value)` / `get_expr()` - 式を設定または返します。
- `inputs(value)` / `set_inputs(value)` / `add_input(value)` - 入力列を設定、返却、または追加します。
- `outputs(value)` / `set_outputs(value)` / `add_output(value)` - 出力列を設定、返却、または追加します。
- `params(value)` / `set_params(value)` / `add_param(key, value)` - 操作のパラメーターを設定、返却、または追加します。

</NextChannel>

<NextChannel action="include">

- `new()`

    SDK のデフォルト値で初期化された値を作成します。

- `op(value)` / `set_op(value)` / `get_op()`

    操作名を設定または返します。

- `expr(value)` / `set_expr(value)` / `get_expr()`

    式を設定または返します。

- `inputs(value)` / `set_inputs(value)` / `add_input(value)`

    入力列を設定、返却、または追加します。

- `outputs(value)` / `set_outputs(value)` / `add_output(value)`

    出力列を設定、返却、または追加します。

- `params(value)` / `set_params(value)` / `add_param(key, value)`

    操作のパラメーターを設定、返却、または追加します。

</NextChannel>

## 例\{#example}

```rust
let chain = FunctionChain::new()
    .name("post_process")
    .stage(FunctionChainStage::PostProcess)
    .map("score_boosted", FunctionChainExpr::new().name("num_combine").add_arg(col("score")).add_param("weight", 1.5))
    .limit(5, 0);
```
