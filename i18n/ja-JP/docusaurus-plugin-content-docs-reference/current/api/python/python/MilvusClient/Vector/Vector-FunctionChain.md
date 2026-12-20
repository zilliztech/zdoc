---
title: "FunctionChain | Python"
slug: /python/python/Vector-FunctionChain
sidebar_label: "FunctionChain"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FunctionChain インスタンスは、1 つの実行ステージにバインドされた map 操作と sort 操作の名前付きシーケンスであるサーバー側の関数チェーンを構成します。 | Python"
type: docx
token: Qp9tdzovXo3xCvxPlszcLGcInPh
sidebar_position: 1
keywords: 
  - 近似最近傍探索
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionChain
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FunctionChain

**FunctionChain** インスタンスは、指定した実行ステージで実行される関数チェーン操作を構成し、シリアル化するための可変ビルダーです。

```python
class pymilvus.FunctionChain
```

## コンストラクター\{#constructor}

指定した実行ステージ用の **FunctionChain** インスタンスを構築します。

```python
FunctionChain(
    stage: FunctionChainStage,
    name: str = "",
)
```

**パラメーター：**

- **stage** (*[FunctionChainStage](./Vector-FunctionChainStage)*)

    **[必須]**

    チェーンを実行する実行ステージです。**FunctionChainStage** 値、またはこれに変換できる整数値を受け入れます。

- **name** (*str*)

    チェーンの名前です。省略可能です。

**戻り値の型：**

*FunctionChain*

**戻り値：**

以下のフルーエントメソッドで拡張でき、検索操作の `function_chains` パラメーターに渡すことができる **FunctionChain** インスタンスです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    **stage** が不明な場合、または **name** が文字列でない場合にスローされます。

## プロパティ\{#properties}

- **name** (*str*)

    この関数チェーンに割り当てられた名前です。

- **stage** (*[FunctionChainStage](./Vector-FunctionChainStage)*)

    この関数チェーンの正規化された実行ステージです。

- **ops** (*Sequence[FunctionChainOp]*)

    このチェーンに追加された操作を、挿入順に格納した不変タプルです。各エントリは `FunctionChainOp` です（後述）。

## FunctionChainOp\{#functionchainop}

関数チェーンパイプライン内の単一の操作です。

```python
@dataclass(frozen=True)
class FunctionChainOp:
    op: str
    expr: Optional[FunctionChainExpr] = None
    inputs: Tuple[str, ...] = ()
    outputs: Tuple[str, ...] = ()
    params: Mapping[str, Any] = field(default_factory=dict)
```

**フィールド：**

- **op** (*str*)

    操作名です。たとえば `"map"`、`"sort"`、`"limit"` などです。空でない文字列である必要があります。

- **expr** (*FunctionChainExpr | None*)

    操作に付加されるオプションの式です。`map` 操作では、これを出力値の計算に使用します。

- **inputs** (*Tuple[str, ...]*)

    操作で使用する入力列名です。

- **outputs** (*Tuple[str, ...]*)

    操作によって生成される出力列名です。

- **params** (*Mapping[str, Any]*)

    操作パラメーターです。キーは空でない文字列である必要があり、値はサポートされている Python リテラルである必要があります。

## FunctionChainExpr\{#functionchainexpr}

関数チェーン操作で使用される関数呼び出し式です。

```python
@dataclass(frozen=True)
class FunctionChainExpr:
    name: str
    args: Tuple[FunctionChainArg, ...] = ()
    params: Mapping[str, Any] = field(default_factory=dict)
```

**フィールド：**

- **name** (*str*)

    呼び出す関数の名前です。空でない文字列である必要があります。

- **args** (*Tuple[FunctionChainArg, ...]*)

    位置引数の式です。各引数には、`ColumnRef`（フィールド入力用に `col()` で作成）またはサポートされている Python リテラルを指定できます。

- **params** (*Mapping[str, Any]*)

    キーワード形式の関数パラメーターです。キーは空でない文字列である必要があり、値はサポートされている Python リテラルである必要があります。

## メソッド\{#methods}

- **merge(strategy, weights=None, norm_score=None, k=None)**

    Hybrid Search のマージ操作を追加します。`rrf` は `k` と省略可能な入力ごとの `weights` を受け入れます。`weighted` には `weights` が必要です。`max`、`sum`、`avg` はスコアを任意で正規化します。PyMilvus v3.0.3 以降で利用できます。

- **map(output, expr)**

    式の結果を出力フィールドに書き込む map 操作を追加します。

- **sort(by, desc=True, tie_break_col=None)**

    列を基準とする sort 操作を追加します。必要に応じて、タイブレーク列を指定することもできます。

- **limit(limit, offset=0)**

    オプションのオフセットを指定して limit 操作を追加します。

- **to_proto()**

    このチェーンを `schema_pb2.FunctionChain` protobuf メッセージにシリアル化します。

## 例\{#example}

L2 再ランキングステージ用の重み付きマージ関数チェーンを構築します。

```python
from pymilvus import FunctionChain, FunctionChainStage

chain = FunctionChain(FunctionChainStage.L2_RERANK).merge(
    "weighted",
    weights=[0.7, 0.3],
)
```
