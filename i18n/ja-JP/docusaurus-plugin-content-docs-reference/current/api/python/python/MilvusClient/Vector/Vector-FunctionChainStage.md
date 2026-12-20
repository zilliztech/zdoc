---
title: "FunctionChainStage | Python"
slug: /python/python/Vector-FunctionChainStage
sidebar_label: "FunctionChainStage"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "FunctionChainStage インスタンスは、関数チェーンを実行できる1つの実行ステージです。 | Python"
type: docx
token: IUVldU03IosKJqxo8W9cU0g5nWh
sidebar_position: 2
keywords: 
  - LLM 評価
  - スパースと高密度
  - 高密度ベクトル
  - Hierarchical Navigable Small Worlds
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionChainStage
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FunctionChainStage

以下の定数を提供する列挙型です。

```python
class FunctionChainStage(IntEnum):
    UNSPECIFIED = 0
    INGESTION = 1
    PRE_PROCESS = 2
    L0_RERANK = 3
    L1_RERANK = 4
    L2_RERANK = 5
    POST_PROCESS = 6
```

**定数：**

- **UNSPECIFIED** (0)

    ステージが指定されていません。

- **INGESTION** (1)

    データの取り込み中に実行されます。

- **PRE_PROCESS** (2)

    メインの query/search 処理の前に実行されます。

- **L0_RERANK** (3)

    最初のリランクステージで実行されます。

- **L1_RERANK** (4)

    2 番目のリランクステージで実行されます。

- **L2_RERANK** (5)

    3 番目のリランクステージで実行されます。

- **POST_PROCESS** (6)

    メインの query/search 処理の後に実行されます。

## 例\{#example}

L2 リランクステージ用の関数チェーンを作成します。

```python
from pymilvus import FunctionChain, FunctionChainStage

chain = FunctionChain(FunctionChainStage.L2_RERANK)
```
