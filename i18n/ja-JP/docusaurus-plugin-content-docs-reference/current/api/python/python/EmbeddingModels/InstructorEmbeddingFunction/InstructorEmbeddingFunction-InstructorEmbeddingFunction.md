---
title: "InstructorEmbeddingFunction | Python"
slug: /python/python/InstructorEmbeddingFunction-InstructorEmbeddingFunction
sidebar_label: "InstructorEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"InstructorEmbeddingFunction は、Instructor 埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: YmnmdEeHFoctZexccqNcr8xXn8c
sidebar_position: 3
keywords: 
  - 音声検索
  - セマンティック検索とは
  - 埋め込みモデル
  - 画像類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - InstructorEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# InstructorEmbeddingFunction

InstructorEmbeddingFunction は、Instructor 埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.InstructorEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに InstructorEmbeddingFunction を構築します。

```python
InstructorEmbeddingFunction(
    model_name: str = "hkunlp/instructor-xl",
    batch_size: int = 32,
    query_instruction: str = "Represent the question for retrieval:",
    doc_instruction: str = "Represent the document for retrieval:",
    device: str = "cpu",
    normalize_embeddings: bool = True,
    **kwargs
)
```

**パラメーター:**

- **model_name** (*string*)

    エンコードに使用する Instructor 埋め込みモデルの名前です。値のデフォルトは `hkunlp/instructor-xl` です。詳細については、[Model List](https://github.com/xlang-ai/instructor-embedding?tab=readme-ov-file#model-list) を参照してください。

- **batch_size** (*int*)

    計算に使用するバッチサイズです。各バッチでまとめて処理される文の数を決定します。

- **query_instruction** (*string*)

    クエリまたは質問の埋め込みを生成する方法をモデルに指示するタスク固有の命令です。

- **doc_instruction** (*string*)

    ドキュメントの埋め込みを生成するようモデルに指示するタスク固有の命令です。

- **device** (*string*)

    計算に使用する torch.device を指定します。指定しない場合、関数はデフォルトのデバイスを使用します。

- **normalize_embeddings** (*bool*)

    `True` に設定すると、返されるベクトルの長さは 1 になり、正規化されていることを示します。この場合、類似検索ではコサイン類似度ではなく、より高速なドット積（`util.dot_score`）を使用します。

- **kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[instructor-embedding](https://github.com/xlang-ai/instructor-embedding?tab=readme-ov-file#the-encode-function) を参照してください。

## 例\{#example}

```python
from pymilvus.model.dense import InstructorEmbeddingFunction

ef = InstructorEmbeddingFunction(
    model_name="hkunlp/instructor-xl", # Defaults to \`hkunlp/instructor-xl\`
    query_instruction="Represent the question for retrieval:",
    doc_instruction="Represent the document for retrieval:"
)
```
