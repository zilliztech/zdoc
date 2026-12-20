---
title: "NomicEmbeddingFunction | Python"
slug: /python/python/NomicEmbeddingFunction-NomicEmbeddingFunction
sidebar_label: "NomicEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"NomicEmbeddingFunction は、Nomic 埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: OOQvdXDqdoqKfmxEkTecfuVMnsb
sidebar_position: 3
keywords: 
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - LLM-as-a-judge
  - ハイブリッドベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - NomicEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# NomicEmbeddingFunction

NomicEmbeddingFunction は、Nomic 埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.NomicEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに NomicEmbeddingFunction を構築します。

```python
NomicEmbeddingFunction(
    model_name: str = "nomic-embed-text-v1.5",
    task_type: str = "search_document",
    dimensions: int = 768,
    **kwargs
)
```

**パラメーター：**

- **model_name**（*string*）

    エンコードに使用する Nomic 埋め込みモデルの名前です。値のデフォルトは `nomic-embed-text-v1.5` です。詳細については、[Nomic 公式ドキュメント](https://docs.nomic.ai/atlas/models/image-embedding) を参照してください。

- **task_type**（*string*）

    モデルが使用されるタスクの種類です。

- **dimensions**（*int*）

    出力される埋め込みの次元数です。

- **kwargs**

    - **long_text_mode**（*string*）

        モデルが受け入れ可能な長さを超えるテキストの処理方法です。`mean` または `truncate` のいずれかです。

## 例\{#example}

```python
from pymilvus.model.dense import NomicEmbeddingFunction

ef = NomicEmbeddingFunction(
    model_name="nomic-embed-text-v1.5", # Specify the model name
)
```
