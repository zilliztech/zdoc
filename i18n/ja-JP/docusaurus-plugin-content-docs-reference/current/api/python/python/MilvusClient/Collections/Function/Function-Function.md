---
title: "Function | Python"
slug: /python/python/Function-Function
sidebar_label: "Function"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "ユーザーが提供する生データからベクトル埋め込みを生成する、または Milvus の検索結果に再ランキング戦略を適用するための `Function` インスタンスです。 | Python"
type: docx
token: GaCYdVohYoHFhrx897zcmcNfn6e
sidebar_position: 3
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - クラウド
  - Function
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# Function

ユーザーが提供する生データからベクトル埋め込みを生成する、または Milvus の検索結果に再ランキング戦略を適用するための `Function` インスタンスです。

```python
class pymilvus.Function
```

## コンストラクター\{#constructor}

このコンストラクターは、ユーザーの生データをベクトル埋め込みに変換する、または検索結果に再ランキング戦略を適用するように設計された新しい `Function` インスタンスを初期化します。これは、類似検索操作を簡素化する自動プロセスによって実現されます。

```python
Function(
    name: str,
    function_type: FunctionType,
    input_field_names: Union[str, List[str]],
    output_field_names: Union[str, List[str]],
    description: str = "",
)
```

**パラメーター：**

- `name` (*str*)

    **[必須]**

    関数の名前です。この識別子は、クエリおよびコレクション内で関数を参照するために使用されます。

- `function_type` (*[FunctionType](./Collections-FunctionType)*)

    **[必須]**

    使用する埋め込み関数の種類です。指定可能な値は次のとおりです。

    - FunctionType.BM25: BM25 ランキングアルゴリズムに基づき、VARCHAR または TEXT フィールドからスパースベクトルを生成します。

    - FunctionType.TEXTEMBEDDING: VARCHAR または TEXT フィールドから意味を捉える密ベクトルを生成します。

    - `FunctionType.MINHASH`: ドキュメント間の [Jaccard similarity](https://en.wikipedia.org/wiki/Jaccard_index) を近似するバイナリベクトルを生成します。

- `FunctionType.RERANK`: 検索結果に再ランキング戦略を適用します。

- `input_field_names` (*Union[str, List[str]]*)

    **[必須]**

    ベクトル表現への変換が必要な生データを含む VARCHAR または TEXT フィールドの名前です。FunctionType.BM25 および FunctionType.TEXTEMBEDDING の場合、このパラメーターは 1つのフィールド名のみを受け付けます。

- `output_field_names` (*Union[str, List[str]]*)

    生成された埋め込みが格納されるフィールドの名前です。これは、コレクションスキーマで定義されたベクトルフィールドに対応している必要があります。このパラメーターは 1つのフィールド名のみを受け付けます。

    <Admonition type="info" icon="📘" title="Notes">
    
    これは、`function_type` を `FunctionType.BM25` および `FunctionType.TEXTEMBEDDING` に設定した場合にのみ適用されます。

    </Admonition>

- `params` (*dict*)

    埋め込み/ranking 関数の構成辞書です。サポートされるキーは `function_type` によって異なります。

    - `FunctionType.BM25`: パラメーターは不要です。空の辞書を渡すか、完全に省略します。

    - `FunctionType.TEXTEMBEDDING`:

        - `provider` (*str*)

            埋め込みモデルのプロバイダーです。指定可能な値は次のとおりです。

            - `openai`（[OpenAI](https://milvus.io/docs/openai.md)）

            - `azure_openai`（[Microsoft Azure OpenAI](https://milvus.io/docs/azure-openai.md)）

            - `dashscope`（[DashScope](https://milvus.io/docs/dashscope.md)）

            - `bedrock`（[Amazon Bedrock](https://milvus.io/docs/bedrock.md)）

            - `vertexai`（[Google Cloud Vertext AI](https://milvus.io/docs/vertex-ai.md)）

            - `voyageai`（[Voyage AI](https://milvus.io/docs/voyage-ai.md)）

            - `cohere`（[Cohere](https://milvus.io/docs/cohere.md)）

            - `siliconflow`（[SiliconFlow](https://milvus.io/docs/siliconflow.md)）

            - `TEI`（[Hugging Face Text Embedding Inference](https://milvus.io/docs/hugging-face-tei.md)）

        - `model_name` (*str*)

            使用する埋め込みモデルの名前です。値はプロバイダーによって異なります。詳細については、各プロバイダーのドキュメントページを参照してください。

        - `credential` (*str*)

            `milvus.yaml` のトップレベルの `credential:` セクションで定義された認証情報のラベルです。 

            - 指定した場合、Milvus は一致するキーペアまたは API トークンを取得し、サーバー側でリクエストに署名します。

            - 省略した場合（`None`）、Milvus は `milvus.yaml` でターゲットモデルプロバイダー用に明示的に構成された認証情報にフォールバックします。

            - ラベルが不明であるか、参照されたキーが存在しない場合、呼び出しは失敗します。

        - `dim` (*str*)

            出力埋め込みの次元数です。OpenAI の第 3 世代モデルでは、意味情報を大幅に失うことなく、コストとレイテンシーを削減するためにベクトル全体を短縮できます。詳細については、[OpenAI の発表ブログ記事](https://openai.com/blog/new-embedding-models-and-api-updates) を参照してください。

            <Admonition type="info" icon="📘" title="Notes">
            
            ベクトル次元を短縮する場合は、ベクトルフィールドに対してスキーマの `add_field` メソッドで指定した `dim` の値が、埋め込み関数の最終出力次元と一致していることを確認してください。

            </Admonition>

    - `FunctionType.RERANK`: リランカーの種類に基づいて `params` を構成します。

        - **Weighted Ranker**

            ```python
            params = {
                "reranker": "weighted", # Required
                "weights": [0.1, 0.9], # List[float], weights per search path ∈ [0,1]
                "norm_score": True  # Optional
            }
            ```

            - `reranker` (*str*): 使用する再ランキング方法を指定します。Weighted Ranker を使用するには、`weighted` に設定する必要があります。

            - `weights` (*List[float]*): 各検索パスに対応する重みの配列です。値の範囲は [0,1] です。詳細については、[Mechanism of Weighted Ranker](https://milvus.io/docs/weighted-ranker.md#Mechanism-of-Weighted-Ranker) を参照してください。

            - `norm_score` (*boolean*): 重み付けの前に生スコアを正規化するかどうか（arctan を使用）です。詳細については、[Mechanism of Weighted Ranker](https://milvus.io/docs/weighted-ranker.md#Mechanism-of-Weighted-Ranker) を参照してください。

        - **RRF Ranker**

            ```python
            params = {
                "reranker": "rrf", # Required
                "k": 100  # Optional (default: 60)
            }
            ```

            - `reranker` (*str*): 使用する再ランキング方法を指定します。RRF Ranker を使用するには、`"rrf"` に設定する必要があります。

            - `k` (*int*): ドキュメントの順位が与える影響を制御するスムージングパラメーターです。`k` の値が大きいほど、上位の順位に対する感度が低下します。値の範囲は（0, 16384）、デフォルト値は `60` です。詳細については、[Mechanism of RRF Ranker](https://milvus.io/docs/rrf-ranker.md#Mechanism-of-RRF-Ranker) を参照してください。

        - **Decay Ranker**

            ```python
            params={
                "reranker": "decay",            # Specify decay reranker. Must be "decay"
                "function": "gauss",            # Choose decay function type: "gauss", "exp", or "linear"
                "origin": 1720000000,           # Reference point (e.g., Unix timestamp)
                "scale": 7 * 24 * 60 * 60,      # 7 days in seconds
                "offset": 24 * 60 * 60,         # 1 day no-decay zone
                "decay": 0.5                    # Half score at scale distance
            }
            ```

            - `reranker` (*str*): 使用する再ランキング方法を指定します。減衰ランキング機能を有効にするには、`"decay"` に設定する必要があります。

            - `function` (*str*): 適用する数学的な減衰リランカーを指定します。指定可能な値は `"gauss"`、`"expr"`、`"linear"` です。詳細については、[Choose the right decay ranker](https://milvus.io/docs/decay-ranker-overview.md#Choose-the-right-decay-ranker) を参照してください。

            - `origin` (*int*): 減衰スコアの計算元となる基準点です。

            - `scale`  (*int*): 関連性が `decay` の値まで低下する距離または時間です。

            - `offset` (*int*): `origin` の周囲に、項目が最大スコア（減衰スコア = 1.0）を維持する「減衰なしゾーン」を作成します。

            - `decay` (*float*): `scale` 距離でのスコア値であり、曲線の急峻さを制御します。

            減衰ランキングの詳細については、[Decay Ranker Overview](https://milvus.io/docs/decay-ranker-overview.md) を参照してください。

        - **Model Ranker**

            **TEI プロバイダー**：

            ```python
            params={
                "reranker": "model",  # Specify model reranker. Must be "model"
                "provider": "tei",  # Choose provider: "tei" or "vllm"
                "queries": ["machine learning for time series"],  # Query text
                "endpoint": "http://model-service:8080",  # Model service endpoint
                "max_client_batch_size": 32,  # Optional (default: 32)
                "truncate": True,                # Optional: Truncate the inputs that are longer than the maximum supported size
                "truncation_direction": "Right",    # Optional: Direction to truncate the inputs
            }
            ```

            **vLLM プロバイダー**：

            ```python
            params={
                "reranker": "model",        # Specifies model-based reranking
                "provider": "vllm",         # Specifies vLLM service
                "queries": ["renewable energy developments"],  # Query text
                "endpoint": "http://localhost:8080",  # vLLM service address
                "max_client_batch_size": 64,              # Optional: batch size
                "truncate_prompt_tokens": 256,  # Optional: Use last 256 tokens
            }
            ```

            **Cohere プロバイダー**：

            ```python
            params = {
                "reranker": "model",                  # Enables model-based reranking
                "provider": "cohere",                 # Specifies Cohere as the service provider
                "model_name": "rerank-english-v3.0",  # Cohere rerank model to use
                "queries": ["renewable energy developments"],  # Query text for relevance evaluation
                "max_client_batch_size": 128,         # Optional: batch size for model service requests (default: 128)
                "max_tokens_per_doc": 4096,           # Optional: max tokens per document (default: 4096)
                "credential": "your-cohere-api-key" # Optional: authentication credential for Cohere API
            }
            ```

            **Voyage AI プロバイダー**：

            ```python
            params = {
                "reranker": "model",                    # Enables model-based reranking
                "provider": "voyageai",                 # Specifies Voyage AI as the service provider
                "model_name": "rerank-2.5",             # Voyage AI reranker to use
                "queries": ["renewable energy developments"],  # Query text for relevance evaluation
                "max_client_batch_size": 128,           # Optional: batch size for model service requests (default: 128)
                "truncation": True,                     # Optional: enable input truncation (default: True)
                "credential": "your-voyage-api-key"   # Optional: if not set, uses VOYAGE_API_KEY env var
            }
            
            ```

            **SiliconFlow プロバイダー**：

            ```python
            params = {
                "reranker": "model",                        # Enables model-based reranking
                "provider": "siliconflow",                  # Specifies SiliconFlow as the service provider
                "model_name": "BAAI/bge-reranker-v2-m3",    # SiliconFlow reranking model to use
                "queries": ["renewable energy developments"],  # Query text for relevance evaluation
                "max_client_batch_size": 128,               # Optional: batch size for model service requests (default: 128)
                "max_chunks_per_doc": 5,                    # Optional: max chunks per document for supported models
                "overlap_tokens": 50,                       # Optional: token overlap between chunks for supported models
                "credential": "your-siliconflow-api-key"  # Optional: if not set, uses SILICONFLOW_API_KEY env var
            }
            ```

            - `reranker` (*str*): モデルベースの再ランキングを有効にするには、`"model"` に設定する必要があります。

            - `provider` (*str*): 再ランキングに使用するモデルサービスプロバイダーです。指定可能な値は `"tei"` または `"vllm"` です。詳細については、[Choose a model provider for your needs](https://milvus.io/docs/model-ranker-overview.md#Choose-a-model-provider-for-your-needs) を参照してください。

            - `queries` (*List[str]*): 再ランキングモデルが関連性スコアを計算するために使用するクエリ文字列のリストです。

            - `endpoint` (*str*): モデルサービスの URL です。

            - `max_client_batch_size` *(int)*: 1 回のバッチで処理するドキュメントの最大数です。デフォルト値は 32 です。

            - `truncate` *(bool)*: **[TEI のみ]** サポートされる最大サイズを超える入力を切り捨てるかどうかです。詳細については、[TEI Ranker](https://milvus.io/docs/tei-ranker.md) を参照してください。

            - `truncation_direction` (*str*): **[TEI のみ]** 切り捨ての方向（`"Left"` または `"Right"`）です。詳細については、[TEI Ranker](https://milvus.io/docs/tei-ranker.md) を参照してください。

            - `truncate_prompt_tokens` *(int)*: **[vLLM のみ]** 切り捨て時にプロンプトの末尾から保持するトークン数です。詳細については、[vLLM Ranker](https://milvus.io/docs/vllm-ranker.md) を参照してください。

            - `max_tokens_per_doc` *(int)*: **[Cohere のみ]** ドキュメントごとの最大トークン数です。長いドキュメントは、指定したトークン数に自動的に切り捨てられます。詳細については、[Cohere Ranker](https://milvus.io/docs/cohere-ranker.md) を参照してください。

            - `truncation` *(bool)*: **[Voyage AI のみ]** クエリとドキュメントの「コンテキスト長の上限」を満たすために入力を切り捨てるかどうかです。詳細については、[Voyage AI Ranker](https://milvus.io/docs/voyage-ai-ranker.md) を参照してください。

            - `max_chunks_per_doc` *(int)*: **[SiliconFlow のみ]** 1つのドキュメント内から生成されるチャンクの最大数です。詳細については、[SiliconFLow Ranker](https://milvus.io/docs/siliconflow-ranker.md) を参照してください。

            - `overlap_tokens`  *(int)*: **[SiliconFlow のみ]** ドキュメントをチャンクに分割する際の、隣接するチャンク間で重複するトークン数です。詳細については、[SiliconFLow Ranker](https://milvus.io/docs/siliconflow-ranker.md) を参照してください。

- `description` (*str*)

    **[任意]**

    関数の目的の簡単な説明です。これは、ドキュメント化や大規模なプロジェクトでの明確化に役立ち、デフォルト値は空の文字列です。

**戻り値の型：**

生データをベクトル埋め込みに変換する特定の処理動作をカプセル化した `Function` のインスタンスです。

**戻り値：**

Milvus コレクションに登録して、データ挿入時の埋め込み自動生成を可能にする `Function` オブジェクトです。

**例外：**

- `UnknownFunctionType`

    サポートされていない、または認識されない関数タイプが指定された場合に、この例外がスローされます。

- `FunctionIncorrectInputOutputType`

    `input_field_names` または `output_field_names` の 1つ以上のフィールド名が文字列でない場合に、この例外がスローされます。

- `FunctionDuplicateInputs`

    `input_field_names` に重複するフィールド名がある場合に、この例外がスローされます。

- `FunctionDuplicateOutputs`

    `output_field_names` に重複するフィールド名がある場合に、この例外がスローされます。

- `FunctionCommonInputOutput`

    `input_field_names` と `output_field_names` の間に重複があり、同じフィールド名が両方に含まれている場合に、この例外がスローされます。

## 例\{#examples}

- `BM25` を使用します

    ```python
    from pymilvus import Function, FunctionType
    
    # use BM25
    bm25_function = Function(
        name="bm25_fn",
        input_field_names=["document_content"],
        output_field_names=["sparse_vector"],
        function_type=FunctionType.BM25,
    )
    ```

- `TEXTEMBEDDING` を使用します

    ```python
    from pymilvus import Function, FunctionType
    
    # use TEXTEMBEDDING
    text_embedding_function = Function(
        name="openai_embedding",                        # Unique identifier for this embedding function
        function_type=FunctionType.TEXTEMBEDDING,       # Type of embedding function
        input_field_names=["document"],                 # Scalar field to embed
        output_field_names=["dense"],                   # Vector field to store embeddings
        params={                                        # Provider-specific configuration (highest priority)
            "provider": "openai",                       # Embedding model provider
            "model_name": "text-embedding-3-small",     # Embedding model
            # "credential": "apikey1",                    # Optional: Credential label specified in milvus.yaml
            # Optional parameters:
            # "dim": "1536",                            # Optionally shorten the output vector dimension
            # "user": "user123"                         # Optional: identifier for API tracking
        }
    )
    ```

- `RERANK` を使用します

    ```python
    from pymilvus import Function, FunctionType
    
    # use RERANK
    model_ranker = Function(
        name="semantic_ranker",  # Function identifier
        input_field_names=["document"],  # VARCHAR field to use for reranking
        function_type=FunctionType.RERANK,  # Must be set to RERANK
        params={
            "reranker": "model",  # Specify model reranker. Must be "model"
            "provider": "tei",  # Choose provider: "tei" or "vllm"
            "queries": ["machine learning for time series"],  # Query text
            "endpoint": "http://model-service:8080",  # Model service endpoint
            # "max_client_batch_size": 32  # Optional: batch size for processing
        }
    )
    ```
