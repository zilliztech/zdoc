---
title: "SemanticHighlighter | Python"
slug: /python/python/Highlighter-SemanticHighlighter
sidebar_label: "SemanticHighlighter"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**SemanticHighlighter** は、検索結果のテキストフィールドに対する後処理のセマンティックハイライトを構成します。完全一致する用語を照合するレキシカルハイライトとは異なり、セマンティックハイライトは、クエリとの意味的類似性に基づいて関連するテキストセグメントを特定し、マークします。ハイライトは、カスタマイズ可能なタグを使用して一致したスパンに注釈を付けます。取得、フィルタリング、ランキング、スコアリングには影響しません。 | Python"
type: origin
token: shared-Highlighter-SemanticHighlighter
displayed_sidebar: pythonSidebar

---

# SemanticHighlighter

**SemanticHighlighter** は、検索結果のテキストフィールドに対する後処理のセマンティックハイライトを構成します。完全一致する用語を照合するレキシカルハイライトとは異なり、セマンティックハイライトは、クエリとの意味的類似性に基づいて関連するテキストセグメントを特定し、マークします。ハイライトは、カスタマイズ可能なタグを使用して一致したスパンに注釈を付けます。取得、フィルタリング、ランキング、スコアリングには影響しません。

```python
class pymilvus.SemanticHighlighter
```

## コンストラクター\{#constructor}

セマンティック検索で使用するハイライター設定を初期化します。

```python
SemanticHighlighter(
    queries: List[str],
    input_fields: List[str],
    pre_tags: Optional[List[str]] = None,
    post_tags: Optional[List[str]] = None,
    threshold: Optional[float] = None,
    highlight_only: Optional[bool] = None,
    model_deployment_id: Optional[str] = None,
    max_client_batch_size: Optional[int] = None,
)
```

**パラメーター：**

- **queries** (*list[str]*)

    ドキュメントと照合する検索クエリのリストです。ハイライターは、これらのクエリを使用して、結果内で意味的に関連するテキストセグメントを特定します。

- **input_fields** (*list[str]*)

    ハイライトするスキーマフィールドです。検索結果内のどのテキストフィールドをセマンティックハイライトの対象として処理するかを指定します。

- **pre_tags** (*list[str]*)

    返されるハイライト内で、一致した各セグメントの前に挿入されるタグです。プレーン文字列（例：`{`）または HTML セーフなマーカー（例：`<em>`、`<mark>`）をサポートします。複数のタグを指定した場合、タグは一致した順序に従ってローテーションされます。

- **post_tags** (*list[str]*)

    一致した各セグメントの後に挿入されるタグで、`pre_tags` とペアになります。複数のタグを指定した場合、ローテーションは `pre_tags` と同じ順序に従います。

- **threshold** (*float*)

    ハイライトの「十分な一致」を定義する最小信頼スコア（0.0～1.0）です。セマンティックハイライトは、top-k の取得後に項目ごとに適用されます。このしきい値を超えてクエリに意味的に一致するセグメントのみが、`pre_tags`/`post_tags` を使用してハイライトされたフラグメントを返します。未設定の場合、しきい値を下回るセグメントは空の結果（`fragments=[], scores=[]`）を返します。

- **highlight_only** (*bool*)

    `True`（デフォルト）の場合、クエリに意味的に関連する文単位のフラグメントのみが返され、最も関連性の高いコンテキストに集中するのに役立ちます。`False` に設定した場合は、長さがモデルのコンテキスト制限を超えない限り、それらのフラグメントを含む段落全体が代わりに返されます。ただし、段落全体が返される場合、`scores` フィールドは意味を持たなくなります。

- **model_deployment_id** (*str*)

    セマンティック推論に使用するデプロイ済みハイライトモデルの ID です。このモデルは、クエリとドキュメントセグメントの間で意味的類似性がどのように計算されるかを決定します。

- **max_client_batch_size** (*int*)

    1 バッチで処理する項目数を制限します。メモリ使用量と処理スループットを制御するのに役立ちます。

**戻り値の型：**

*SemanticHighlighter*

**戻り値：**

SemanticHighlighter オブジェクトです。

## 例\{#examples}

密ベクトル検索で意味的に関連するテキストをハイライトします：

```python
from pymilvus import MilvusClient, SemanticHighlighter

queries = ["When was artificial intelligence founded",
           "Where was Alan Turing born?"]

highlighter = SemanticHighlighter(
    queries,
    ["document"],
    pre_tags=["<mark>"],
    post_tags=["</mark>"],
    model_deployment_id="your-model-deployment-id",
)

results = client.search(
    collection_name="your_collection",
    data=queries,
    anns_field="dense",
    limit=3,
    output_fields=["document"],
    highlighter=highlighter,
)
```

検索結果には、ハイライトされたフラグメントとその信頼スコアを含む `highlight` フィールドが含まれます：

```python
# Example output:
# hit: {
#     'id': 1,
#     'distance': 0.766,
#     'entity': {'document': 'Artificial intelligence was founded as an academic discipline in 1956.'},
#     'highlight': {
#         'document': {
#             'fragments': ['<mark>Artificial intelligence was founded as an academic discipline in 1956.</mark>'],
#             'scores': [1.0]
#         }
#     }
# }
```

`threshold` を使用して、信頼度の低いハイライトをフィルタリングします：

```python
from pymilvus import MilvusClient, SemanticHighlighter

highlighter = SemanticHighlighter(
    queries=["machine learning applications"],
    input_fields=["content"],
    pre_tags=["<em>"],
    post_tags=["</em>"],
    threshold=0.8,
    model_deployment_id="your-model-deployment-id",
)

results = client.search(
    collection_name="your_collection",
    data=["machine learning applications"],
    anns_field="dense",
    limit=10,
    output_fields=["content"],
    highlighter=highlighter,
)
```
