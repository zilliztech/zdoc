---
title: "FunctionChain | Python"
slug: /python/python/Vector-FunctionChain
sidebar_label: "FunctionChain"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FunctionChain 实例用于组合服务端函数链，即绑定到单个执行阶段的具名 map 和 sort 操作序列。 | Python"
type: docx
token: Qp9tdzovXo3xCvxPlszcLGcInPh
sidebar_position: 1
keywords: 
  - 近似最近邻搜索
  - DiskANN
  - 稀疏向量
  - 向量维度
  - Zilliz
  - Zilliz Cloud
  - 云
  - FunctionChain
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FunctionChain

**FunctionChain** 实例是一个可变构建器，用于组合和序列化在指定执行阶段运行的函数链操作。

```python
class pymilvus.FunctionChain
```

## 构造函数\{#constructor}

为给定执行阶段构造 **FunctionChain** 实例。

```python
FunctionChain(
    stage: FunctionChainStage,
    name: str = "",
)
```

**参数：**

- **stage**（*[FunctionChainStage](./Vector-FunctionChainStage)*）

    **[必需]**

    函数链应运行的执行阶段。接受 **FunctionChainStage** 值或可转换为该类型的整数值。

- **name**（*str*）

    函数链的可选名称。

**返回类型：**

*FunctionChain*

**返回：**

一个 **FunctionChain** 实例，可使用下述链式方法扩展，并传递给搜索操作的 `function_chains` 参数。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当 **stage** 未知或 **name** 不是字符串时引发。

## 属性\{#properties}

- **name**（*str*）

    分配给此函数链的名称。

- **stage**（*[FunctionChainStage](./Vector-FunctionChainStage)*）

    此函数链规范化后的执行阶段。

- **ops**（*Sequence[FunctionChainOp]*）

    添加到此函数链的操作的不可变元组，按插入顺序排列。每个条目都是一个 `FunctionChainOp`（见下文）。

## FunctionChainOp\{#functionchainop}

函数链管道中的单个操作。

```python
@dataclass(frozen=True)
class FunctionChainOp:
    op: str
    expr: Optional[FunctionChainExpr] = None
    inputs: Tuple[str, ...] = ()
    outputs: Tuple[str, ...] = ()
    params: Mapping[str, Any] = field(default_factory=dict)
```

**字段：**

- **op**（*str*）

    操作名称，例如 `"map"`、`"sort"` 或 `"limit"`。必须为非空字符串。

- **expr**（*FunctionChainExpr | None*）

    附加到操作的可选表达式。`map` 操作使用它来计算输出值。

- **inputs**（*Tuple[str, ...]*）

    此操作使用的输入列名。

- **outputs**（*Tuple[str, ...]*）

    此操作生成的输出列名。

- **params**（*Mapping[str, Any]*）

    操作参数。键必须为非空字符串，值必须为受支持的 Python 字面量。

## FunctionChainExpr\{#functionchainexpr}

函数链操作所使用的函数调用表达式。

```python
@dataclass(frozen=True)
class FunctionChainExpr:
    name: str
    args: Tuple[FunctionChainArg, ...] = ()
    params: Mapping[str, Any] = field(default_factory=dict)
```

**字段：**

- **name**（*str*）

    要调用的函数名称。必须为非空字符串。

- **args**（*Tuple[FunctionChainArg, ...]*）

    位置表达式参数。每个参数可以是 `ColumnRef`（通过 `col()` 创建，用于字段输入）或受支持的 Python 字面量。

- **params**（*Mapping[str, Any]*）

    关键字风格的函数参数。键必须为非空字符串，值必须为受支持的 Python 字面量。

## 方法\{#methods}

- **merge(strategy, weights=None, norm_score=None, k=None)**

    追加一个混合搜索合并操作。`rrf` 接受 `k` 和可选的各输入 `weights`；`weighted` 需要 `weights`；`max`、`sum` 和 `avg` 可选择对分数进行归一化。在 PyMilvus v3.0.3 或更高版本中可用。

- **map(output, expr)**

    追加一个 map 操作，将表达式结果写入输出字段。

- **sort(by, desc=True, tie_break_col=None)**

    追加一个按列执行的排序操作，可选择使用平局决胜列。

- **limit(limit, offset=0)**

    追加一个带可选偏移量的 limit 操作。

- **to_proto()**

    将此函数链序列化为 `schema_pb2.FunctionChain` protobuf 消息。

## 示例\{#example}

为 L2 重排阶段构建一个加权合并函数链。

```python
from pymilvus import FunctionChain, FunctionChainStage

chain = FunctionChain(FunctionChainStage.L2_RERANK).merge(
    "weighted",
    weights=[0.7, 0.3],
)
```
