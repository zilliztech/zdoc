---
title: "OnnxEmbeddingFunction | Python"
slug: /python/python/OnnxEmbeddingFunction-OnnxEmbeddingFunction
sidebar_label: "OnnxEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"OnnxEmbeddingFunction は、Open Neural Network Exchange（ONNX）埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: MVLRdU9nPonUeExs7ogctwZ1n4c
sidebar_position: 3
keywords: 
  - セマンティック検索
  - 異常検知
  - sentence transformers
  - レコメンダーシステム
  - zilliz
  - zilliz cloud
  - クラウド
  - OnnxEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# OnnxEmbeddingFunction

OnnxEmbeddingFunction は、Open Neural Network Exchange（ONNX）埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.OnnxEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに OnnxEmbeddingFunction を構築します。

```python
OnnxEmbeddingFunction(
    model_name: str = "GPTCache/paraphrase-albert-onnx",
    tokenizer_name: str = "GPTCache/paraphrase-albert-small-v2"
)
```

**パラメーター：**

- **model_name** (*string*)

    事前トレーニング済みの ONNX モデルファイルを格納している Hugging Face Hub のリポジトリ ID です。たとえば、提供されているコードでは、デフォルトで `GPTCache/paraphrase-albert-onnx` に設定されています。このリポジトリには、テキスト分類、トークン分類、特徴抽出など、目的の自然言語処理タスクに対応する互換性のある ONNX モデルが含まれている必要があります。

- **tokenizer_name** (*string*)

    指定された ONNX モデルと互換性のあるトークナイザー設定を格納している Hugging Face Hub のリポジトリ ID です。提供されているコードでは、デフォルトで `GPTCache/paraphrase-albert-small-v2` に設定されています。トークナイザーは、トークン化、パディング、エンコードなどのテキスト前処理を行い、ONNX モデルの入力形式との互換性を確保します。トークナイザーは事前トレーニング済みであり、同じタスク向けの ONNX モデルと互換性がある必要があります。

## 例\{#example}

```python
from pymilvus.model.dense import OnnxEmbeddingFunction

onnx_ef = OnnxEmbeddingFunction(
    model_name="GPTCache/paraphrase-albert-onnx", # Defaults to \`GPTCache/paraphrase-albert-onnx\`
    tokenizer_name="GPTCache/paraphrase-albert-small-v2" # Defaults to \`GPTCache/paraphrase-albert-small-v2\`
)
```
