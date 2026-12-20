---
title: "FunctionScore | Python"
slug: /python/python/Vector-FunctionScore
sidebar_label: "FunctionScore"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "FunctionScore インスタンスは、複数の Function を設定可能な方法で組み合わせます。FunctionScore インスタンスをランカーとして使用して、複数の再ランキング Function を組み合わせることができます。 | Python"
type: docx
token: TXPxdXNMtoKZcRxkirkccYSsnId
sidebar_position: 12
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionScore
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FunctionScore

**FunctionScore** インスタンスは、複数の **[Function](./Function-Function)** を設定可能な方法で組み合わせます。**FunctionScore** インスタンスをランカーとして使用して、複数の再ランキング **[Function](./Function-Function)** を組み合わせることができます。

```python
class pymilvus.FunctionScore
```

## コンストラクター\{#constructor}

複数の **[Function](./Function-Function)** を設定可能な方法で組み合わせる **FunctionScore** インスタンスを構築します。

```python
FunctionScore(
    functions: Union[Function, List[Function]],
    params: Optional[Dict] = None,
)
```

**パラメーター：**

- **functions** (*[Function](./Function-Function)*, *List[[Function](./Function-Function)]*)

    現在の FunctionScore インスタンスで組み合わせる [Function](./Function-Function) インスタンス、または [Function](./Function-Function) インスタンスのリストです。

- **params** (*Dict*)

    上記の [Function](./Function-Function) インスタンスを組み合わせる方法を指定します。以下の設定を提供します。

    - **boost_mode** (*str*)

        指定した重みが、一致するエンティティのスコアにどのように影響するかを指定します。指定可能な値は以下の通りです。

        - `Multiply`

            重み付けされた値が、一致するエンティティの元のスコアに指定した重みを乗算した値と等しいことを示します。

            これがデフォルト値です。

        - `Sum`

            重み付けされた値が、一致するエンティティの元のスコアと指定した重みの合計と等しいことを示します。

    - **function_mode** (*str*)

        さまざまな Boost Ranker からの重み付けされた値がどのように処理されるかを指定します。指定可能な値は以下の通りです。

        - `Multiply`

            一致するエンティティの最終スコアが、すべての Boost Ranker からの重み付けされた値の積と等しいことを示します。

            これがデフォルト値です。

        - `Sum`

            一致するエンティティの最終スコアが、すべての Boost Ranker からの重み付けされた値の合計と等しいことを示します。

    **戻り値の型：**

    *FunctionScore*

    **戻り値：**

    設定された方法で組み合わされた Function のセットです。

    ## 例\{#examples}

    ```python
    from pymilvus import Function, FunctionType, FunctionScore
    
    # Create a Boost Ranker with a fixed weight
    fix_weight_ranker = Function(
        name="boost",
        input_field_names=[], # Must be an empty list
        function_type=FunctionType.RERANK,
        params={
            "reranker": "boost",
            "weight": 0.8
        }
    )
    
    # Create a Boost Ranker with a randomly generated weight between 0 and 0.4
    random_weight_ranker = Function(
        name="boost",
        input_field_names=[], # Must be an empty list
        function_type=FunctionType.RERANK,
        params={
            "reranker": "boost",
            "random_score": {
                "seed": 126,
            },
            "weight": 0.4
        }
    )
    
    # Create a Function Score
    ranker = FunctionScore(
        functions=[
            fix_weight_ranker, 
            random_weight_ranker
        ],
        params={
            "boost_mode": "Multiply",
            "function_mode": "Sum"
        }
    )
    ```

## 例\{#example}

```python
from pymilvus import Function, FunctionType, FunctionScore

# Create a Boost Ranker with a fixed weight
fix_weight_ranker = Function(
    name="boost",
    input_field_names=[], # Must be an empty list
    function_type=FunctionType.RERANK,
    params={
        "reranker": "boost",
        "weight": 0.8
    }
)

# Combine multiple rankers with a FunctionScore
ranker = FunctionScore(
    functions=[fix_weight_ranker],
    params={
        "boost_mode": "Multiply",
        "function_mode": "Sum"
    }
)
```
