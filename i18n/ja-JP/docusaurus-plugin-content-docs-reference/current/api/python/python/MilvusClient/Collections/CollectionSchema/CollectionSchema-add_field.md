---
title: "add_field() | Python"
slug: /python/python/CollectionSchema-add_field
sidebar_label: "add_field()"
beta: NEAR DEPRECATE
added_since: Inherit
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、コレクションのスキーマにフィールドを追加します。 | Python"
type: docx
token: N3Fbd0ZZVoFo8DxJ9r8cNgcCnOd
sidebar_position: 1
keywords: 
  - 音声類似検索
  - Elastic ベクトルデータベース
  - Pinecone と Milvus の比較
  - Chroma と Milvus の比較
  - zilliz
  - zilliz cloud
  - クラウド
  - add_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# add_field()

この操作は、コレクションのスキーマにフィールドを追加します。

## リクエスト構文\{#request-syntax}

```python
add_field(
    field_name: str,
    datatype: DataType,
    **kwargs
)
```

**パラメーター：**

- **field_name** (*string*)

    **[必須]**

    フィールドの名前です。

- **[datatype](./Collections-DataType)** (*[DataType](./Collections-DataType)*)

    **[必須]**

    フィールドのデータ型です。

    フィールドごとにデータ型を選択する場合は、次のオプションから選択できます：

    - プライマリフィールド：**DataType.INT64** または **DataType.VARCHAR** を使用します。

    - スカラーフィールド：次のようなさまざまなオプションから選択できます 

        - **DataType.BOOL**,

        - **DataType.INT8**,

        - **DataType.INT16**,

        - **DataType.INT32**,

        - **DataType.INT64**,

        - **DataType.FLOAT**,

        - **DataType.DOUBLE**,

        - **DataType.VARCHAR**,

        - **DataType.TEXT**

    - 複合フィールド：次のようなさまざまなオプションから選択できます 

        - **DataType.JSON**

        - **DataType.ARRAY**

    - ベクトルフィールド：**DataType.BINARY_VECTOR**、**DataType.FLOAT_VECTOR**、**DataType.FLOAT16_VECTOR**、**DataType.BFLOAT16_VECTOR**、**DataType.SPARSE_FLOAT_VECTOR**、または **DataType.INT8_VECTOR** を選択します。

- **is_primary** (*bool*)

    現在のフィールドがコレクションのプライマリフィールドであるかどうかを指定します。

    外部コレクションには適用されません。

    <Admonition type="info" icon="📘" title="Notes">
    
    - 各コレクションにはプライマリフィールドが1つだけあります。
    
    - プライマリフィールドは、**DataType.INT64** 型または **DataType.VARCHAR** 型である必要があります。
    
    </Admonition>

- **max_length** (*int*)

    挿入できる文字列の最大バイト長です。マルチバイト文字（例：Unicode 文字）は 1 文字あたり複数バイトを占める場合があるため、挿入する文字列のバイト長が指定した上限を超えないようにしてください。値の範囲：[1, 65,535]。

    DataType.VARCHAR フィールドでは必須です。DataType.TEXT フィールドでは、このパラメーターを省略します。

- **element_type** (*str*)

    フィールド値に含まれる要素のデータ型です。

    **DataType.ARRAY** フィールドでは必須です。

- **max_capacity** (*int*)

    配列フィールド値に含まれる要素の数です。

    **DataType.ARRAY** フィールドでは必須です。

- **dim** (*int*)

    ベクトル埋め込みの次元です。値は 1 より大きい整数である必要があります。

    **DataType.FLOAT_VECTOR**、**DataType.BINARY_VECTOR**、**DataType.FLOAT16_VECTOR**、または **DataType.BFLOAT16_VECTOR** 型のフィールドでは必須です。**DataType.SPARSE_FLOAT_VECTOR** を使用する場合は、このパラメーターを省略します。

- **is_partition_key** (*bool*)

    現在のフィールドがパーティションキーとして機能するかどうかを指定します。各コレクションにはパーティションキーを1つ持つことができます。

    このパラメーターは Milvus Lite には適用されません。Milvus Lite の制限の詳細については、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

    外部コレクションには適用されません。

    <Admonition type="info" icon="📘" title="Notes">
    
    パーティション指向のマルチテナンシーを容易にするには、フィールドをパーティションキーフィールドとして設定します。これにより、Milvus はフィールド値をハッシュ化し、エンティティを指定した数のパーティションに分散します。
    
    エンティティを取得するときは、特定のフィールド値のエンティティを除外するために、パーティションキーフィールドをブール式で使用するようにしてください。
    
    詳細については、[Use Partition Key](https://milvus.io/docs/use-partition-key) および [Multi-tenancy](https://milvus.io/docs/multi_tenancy.md) を参照してください。

    </Admonition>

- **is_clustering_key** (*bool*)

    現在のフィールドがクラスタリングキーとして機能するかどうかを指定します。各コレクションにはパーティションキーを1つ設定できます。パーティションキーをクラスタリングキーとして使用することもできます。詳細については、クラスタリング Compaction を参照してください。

    外部コレクションには適用されません。

- **mmap_enabled** (*bool*)

    Milvus がフィールドデータを完全に読み込む代わりにメモリにマッピングするかどうかを指定します。設定の詳細については、MMap-enabled Data Storage を参照してください。

- **warmup** (*str*)

    Tiered Storage モードでのこのフィールドの生データに対するウォームアップ戦略です。この設定は、コレクションレベルおよびクラスターレベルのウォームアップのデフォルトを上書きします。指定可能な値：

    - **sync**：セグメントがクエリ可能になる前にフィールドデータをプリロードします。初回クエリのレイテンシが重要な、頻繁にアクセスされるフィールドに使用します。

    - **disable**：プリロードをスキップします。データは初回アクセス時にオンデマンドで取得されます。読み込み時間を短縮するには、大規模なフィールドまたはアクセス頻度の低いフィールドに使用します。

    詳細については、[Warm Up](https://milvus.io/docs/warm-up.md) を参照してください。

- **nullable** (*bool*)

    フィールドが null 値を受け入れられるかどうかを指定する Boolean パラメーターです。有効な値：

    - **True**：フィールドに null 値を含めることができます。これはフィールドが任意であり、エントリのデータが欠落していても許可されることを示します。

    - **False**（デフォルト）：フィールドには各エンティティの有効な値を含める必要があります。データの欠落は許可されないため、このフィールドは必須です。

    詳細については、[Nullable & Default](https://milvus.io/docs/nullable-and-default.md) を参照してください。

- **default_value** (*[DataType](./Collections-DataType)*)

    コレクションスキーマの作成時に、特定のフィールドのデフォルト値を設定します。これは、データの挿入時に値が明示的に指定されていない場合でも、特定のフィールドに初期値を持たせたいときに特に役立ちます。

- **analyzer_params** (*dict*)

    テキスト処理用のアナライザーを構成します。特に `DataType.VARCHAR` または `DataType.TEXT` フィールドに使用します。このパラメーターは、キーワードマッチングまたは全文検索に使用されるテキストフィールド向けに、トークナイザーとフィルターの設定を構成します。アナライザーの種類に応じて、次のいずれかの方法で構成できます：

    - 組み込みアナライザー

        ```python
        analyzer_params = {
            "type": "standard" # Uses the standard built-in analyzer
        }
        ```

        - `type` (*str*)

            Milvus に組み込まれている事前設定済みのアナライザーの種類です。名前を指定するだけで、そのまま使用できます。指定可能な値：`standard`、`english`、`chinese`。詳細については、[Standard Analyzer](https://milvus.io/docs/standard-analyzer.md)、[English Analyzer](https://milvus.io/docs/english-analyzer.md)、および [Chinese Analyzer](https://milvus.io/docs/chinese-analyzer.md) を参照してください。

    - カスタムアナライザー

        ```python
        analyzer_params = {
            "tokenizer": "standard",
            "filter": ["lowercase"],
        }
        ```

        - `tokenizer` (*str*)

            トークナイザーの種類を定義します。指定可能な値：`standard`（デフォルト）、`whitespace`、`jieba`。詳細については、[Standard Tokenizer](https://milvus.io/docs/standard-tokenizer.md)、[Whitespace Tokenizer](https://milvus.io/docs/whitespace-tokenizer.md)、および [Jieba Tokenizer](https://milvus.io/docs/jieba-tokenizer.md) を参照してください。

        - `filter` (*Union[List[str], List[dict]*])

            トークナイザーが生成するトークンを絞り込むフィルターを列挙します。組み込みフィルターとカスタムフィルターのオプションがあります。詳細については、[Alphanumonly Filter](https://milvus.io/docs/alphanumonly-filer.md) などを参照してください。

    外部コレクションには適用されません。

- **multi_analyzer_params** (*dict*)

    多言語コレクション向けに言語固有のテキストアナライザーを構成します。このパラメーターを使用すると、システムはドキュメントの言語に基づいて異なるアナライザーを適用でき、複数の言語にわたるテキスト検索の精度が大幅に向上します。詳細については、[Multi-language Analyzer](https://milvus.io/docs/multi-language-analyzers.md) を参照してください。

    ```python
    multi_analyzer_params = {
        "analyzers": {
            "<analyzer_name>": <analyzer_config>,
            "<analyzer_name>": <analyzer_config>,
            "default": <default_analyzer_config>  # Required
        },
        "by_field": "<language_field_name>",
        "alias": {  # Optional
            "<alias>": "<analyzer_name>"
        }
    }
    ```

    外部コレクションには適用されません。

- **enable_analyzer** (*bool*)

    指定した VARCHAR または TEXT フィールドのテキスト分析を有効にするかどうかを指定します。True に設定すると、Milvus にテキストアナライザーを使用するよう指示します。テキストアナライザーは、フィールドのテキストコンテンツをトークン化してフィルタリングします。

    外部コレクションには適用されません。

- **enable_match** (*bool*)

    指定した `VARCHAR` フィールドのキーワードマッチングを有効にするかどうかを指定します。`True` に設定すると、Milvus はこのフィールドに転置インデックスを作成し、キーワードを迅速かつ効率的に検索できるようにします。`enable_match` は `enable_analyzer` と連携して、構造化された用語ベースのテキスト検索を提供します。`enable_analyzer` がトークン化を処理し、`enable_match` がこれらのトークンに対する検索操作を処理します。

    外部コレクションには適用されません。

- **external_field** (*string*)

    現在のフィールドのマップ先となる外部データファイル内のフィールドの名前です。

**戻り値の型：**

*[CollectionSchema](./CollectionSchema-CollectionSchema)*

**戻り値：**

スキーマに追加されたフィールドを含む **[CollectionSchema](./CollectionSchema-CollectionSchema)** オブジェクトです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import DataType, FieldSchema, CollectionSchema

# Create the primary key field and the vector field
primary_key = FieldSchema(name="id", dtype=DataType.INT64, is_primary=True)
vector = FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=768)

schema = CollectionSchema(
    fields=[primary_key, vector]
)

# Add a scalar field to the schema
schema.add_field(
    field_name="scalar_01",
    datatype=DataType.INT32
)

# Add a TEXT field for long source content
schema.add_field(
    field_name="content",
    datatype=DataType.TEXT,
    enable_analyzer=True
)

# {
#     'auto_id': False, 
#     'description': '', 
#     'fields': [
#         {
#             'name': 'id', 
#             'description': '', 
#             'type': <DataType.INT64: 5>, 
#             'is_primary': True, 
#             'auto_id': False
#         }, 
#         {
#             'name': 'vector', 
#             'description': '', 
#             'type': <DataType.FLOAT_VECTOR: 101>, 
#             'params': {'dim': 768}
#        }, 
#        {
#             'name': 'scalar_01', 
#             'description': '', 
#             'type': <DataType.INT32: 4>
#        }
#     ]
# }
```
