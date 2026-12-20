---
title: "run_analyzer() | Python"
slug: /python/python/Collections-run_analyzer
sidebar_label: "run_analyzer()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は入力データを処理し、トークン化された出力を生成します。 | Python"
type: docx
token: X7tsd4oAxoqVEvxXRkNc1Exqnif
sidebar_position: 6
keywords: 
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - run_analyzer()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# run_analyzer()

この操作は入力データを処理し、トークン化された出力を生成します。

## リクエスト構文\{#request-syntax}

```python
run_analyzer(
    texts: Union[str, List[str]],
    analyzer_params: Union[str, Dict, None] = None,
    with_hash: bool = False,
    with_detail: bool = False,
    collection_name: Optional[str] = None,
    field_name: Optional[str] = None,
    analyzer_names: Optional[Union[str, List[str]]] = None,
    timeout: Optional[float] = None,
)
```

**パラメーター：**

- **texts** (*Union[str, List[str]]*)

    分析する入力テキスト、またはテキストのリストです。

- **analyzer_params** (*Union[str, Dict, None]*)

    アナライザーのパラメーターです。`None` に設定すると、空の辞書がデフォルトになります。

- **with_hash** (*bool*)

    ハッシュベースの処理を含めるかどうかを示すオプションのフラグです。

- **with_detail** (*bool*)

    詳細な分析出力を返すかどうかを示すオプションのフラグです。

- **collection_name** (*str* | *None*)

    アナライザーを実行するコレクションの名前です。

- **field_name** (*str* | *None*)

    入力テキストを分析する際にアナライザー設定が使用されるフィールドの名前です。

- **analyzer_names** (*str* | *list[str]* | *None*)

    実行する組み込みアナライザーの名前、または名前のリストです。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。*None* に設定すると、何らかの応答またはエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*List[str], List[List[str]]*

**戻り値：**

以下を含むタプルです。

- 主要なトークン化出力を表す文字列のリストです。

- 詳細なトークン情報を表す文字列のリストのリストです（詳細出力が有効な場合）。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

analyzer_params = {
    "type": "standard", # Uses the standard built-in analyzer
    "stop_words": ["a", "an", "for"] # Defines a list of common words (stop words) to exclude from tokenization
}

# Sample text to analyze
text = "An efficient system relies on a robust analyzer to correctly process text for various applications."

# Run analyzer
result = client.run_analyzer(
    text,
    analyzer_params
)

print(result)

# Expected output:
# ['efficient', 'system', 'relies', 'on', 'robust', 'analyzer', 'to', 'correctly', 'process', 'text', 'various', 'applications']
```
