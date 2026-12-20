---
title: "CollectionSchema | Python"
slug: /python/python/CollectionSchema-CollectionSchema
sidebar_label: "CollectionSchema"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"CollectionSchema インスタンスは、コレクションのスキーマを表します。スキーマは、コレクションの構造の概要を示します。 | Python"
type: docx
token: SSiodq10FoH26hx2HlccfcAgnje
sidebar_position: 2
keywords: 
  - Chroma ベクトルデータベース
  - NLP 検索
  - LLM ハルシネーション
  - マルチモーダル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - CollectionSchema
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# CollectionSchema

**CollectionSchema** インスタンスは、コレクションのスキーマを表します。スキーマは、コレクションの構造の概要を示します。

```python
class pymilvus.CollectionSchema
```

## コンストラクター\{#constructor}

フィールド、データ型、その他のパラメーターを定義して、コレクションのスキーマを構築します。

```python
CollectionSchema(
    fields: list,
    description: str,
    struct_fields: Optional[List[StructFieldSchema]] = None,
    functions: Optional[List[Function]] = None,
)
```

**パラメーター：**

- **fields** (*list*)

    **[必須]**

    コレクションスキーマのフィールドを定義する **[FieldSchema](./FieldSchema-FieldSchema)** オブジェクトのリストです。

    <Admonition type="info" icon="📘" title="Notes">
    
    フィールドスキーマは単一のフィールドを表し、そのメタデータを保持します。一方、**CollectionSchema** は [FieldSchema](./FieldSchema-FieldSchema) オブジェクトのリストをまとめて、完全なスキーマを定義します。

    </Admonition>

- **description** (*string*)

    スキーマの説明です。

    説明を指定しない場合、空の文字列に設定されます。

- **struct_fields** (*list[[StructFieldSchema](./StructFieldSchema-StructFieldSchema)]* | *None*)

    コレクションスキーマの構造体フィールドを定義する **[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** オブジェクトのリストです。

- **functions** (*list[[Function](./Function-Function)]* | *None*)

    コレクションスキーマの関数を定義する **[Function](./Function-Function)** オブジェクトのリストです。

- **external_source** (*str*)

    AWS S3 オブジェクトパスに類似する外部ソース URI です。

- **external_spec** (*str*)

    外部ソース仕様は、一連の補助パラメーターです：

    - **format** (*str*)

        対象のソースデータファイルの形式です。

        指定可能な値は `parquet`、`vortex`、`lance-table`、`iceberg-table`、`milvus-table` です。`milvus-table` の場合は、`external_source` を Milvus スナップショットのメタデータ JSON パス（例：`s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`）に設定します。

    - **snapshot_id** (*str*)

        Iceberg テーブルの ID です。これは、`format` が `iceberg-table` の場合にのみ適用されます。

    - **extfs** (*string*)

        文字列化された JSON 構造の外部ファイルシステム設定です。

        指定可能なオプションは以下の通りです：

        - **access_key_id** (*string*)

            オブジェクトストレージサービスのアクセスキー ID です。

        - **access_key_val** (*string*)

            オブジェクトストレージサービスのアクセスキー値です。

        - **cloud_provider** (*string*)

            オブジェクトストレージサービスのクラウドプロバイダーです。

        - **region** (*string*)

            オブジェクトストレージサービスのリージョンです。

        - **use_iam** (*string*)

            バケットアクセス認証に AWS IAM を使用するかどうかです。

            指定可能な値は `"true"` または `"false"` です。

        - **iam_endpoint** (*string*)

            AWS IAM STS エンドポイントです。

        - **use_ssl** (*string*)

            SSL を使用してオブジェクトストレージバケットにアクセスするかどうかです。

            指定可能な値は `"true"` または `"false"` です。

        - **use_virtual_host** (*string*)

            バケットアクセスに仮想ホスティングを使用するかどうかです。

            詳細については、[この記事](https://docs.aws.amazon.com/AmazonS3/latest/userguide/VirtualHosting.html) を参照してください。

        - **storage_type** (*string*)

            ストレージタイプです。指定可能な値は `remote` です。

        - **role_arn** (*string*)

            バケット所有者から取得する AWS IAM ロール ARN です。

        - **external_id** (*string*)

            バケット所有者から取得する外部 ID です。

        - **load_frequency** (*string*)

            Milvus が一時的な認証情報を取得する間隔（秒）です。

- **kwargs**

    - **auto_id** (*bool*)

        プライマリフィールドを自動インクリメントするかどうかです。

        **True** に設定すると、プライマリフィールドが自動インクリメントされます。この場合、エラーを防ぐため、挿入するデータにプライマリフィールドを含めないでください。

        このパラメーターは外部コレクションには適用されません。

    - **enable_dynamic_field** (*bool*)

        対象コレクションに挿入するデータに、コレクションのスキーマで定義されていないフィールドが含まれている場合に、Milvus が未定義フィールドの値を動的フィールドに保存することを許可するかどうかです。

        **True** に設定すると、Milvus は **&#36;meta** というフィールドを作成し、挿入されるデータの未定義フィールドとその値を格納します。

        このパラメーターは外部コレクションには適用されません。

        <Admonition type="info" icon="📘" title="Notes">
        
        対象コレクションに挿入するデータに、コレクションのスキーマで定義されていないフィールドが含まれている場合、それらのフィールドはキーと値のペアとして動的フィールドに保存されます。

        </Admonition>

    - **primary_field** (*str*)

        プライマリフィールドの名前です。

        値は、**fields** に列挙されたフィールドの名前である必要があります。

        別の方法として、**[FieldSchema](./FieldSchema-FieldSchema)** オブジェクトを作成するときに **is_primary** を設定できます。

        このパラメーターは外部コレクションには適用されません。

    - **partition_key_field** (*str*)

        パーティションキーとして使用するフィールドの名前です。

        値は、**fields** に列挙されたフィールドの名前である必要があります。

        これを設定すると、Milvus が現在のコレクション内のすべてのパーティションを管理するようになります。

        別の方法として、**[FieldSchema](./FieldSchema-FieldSchema)** オブジェクトを作成するときに **is_partition_key** を設定できます。

        このパラメーターは外部コレクションには適用されません。

        <Admonition type="info" icon="📘" title="Notes">
        
        フィールドがパーティションキーとして指定されると、Milvus はこのフィールド内の一意の値ごとにパーティションを自動的に作成し、それに応じてエンティティを各パーティションに保存します。
        
        これは、パーティション指向のマルチテナンシーなど、特定のキーに基づくデータ分離を実装する場合に特に役立ちます。
        
        別の方法として、**CollectionSchema** オブジェクトを作成するときに **partition_key_field** を設定できます。

        </Admonition>

    - **partition_key_isolation** (*bool*)

        パーティションキーに対するスカラーフィルタリングの検索パフォーマンスをさらに向上させるために、パーティションキー分離を有効にするかどうかです。詳細については、[Use Partition Key Isolation](https://milvus.io/docs/use-partition-key.md#Use-Partition-Key-Isolation) を参照してください。

        このパラメーターは外部コレクションには適用されません。

**戻り値の型：**

*CollectionSchema*

**戻り値：**

**CollectionSchema** オブジェクトです。

**例外：**

- **FieldsTypeException**：

    **fields** パラメーターがリストではない場合に、この例外がスローされます。

- **FieldTypeException**：

    **fields** リスト内のフィールドが **[FieldSchema](./FieldSchema-FieldSchema)** オブジェクトではない場合に、この例外がスローされます。

- **PrimaryKeyException**：

    次の場合に、この例外がスローされます。

    - **primary_field** パラメーターが設定されていますが、値が文字列ではありません。

    - **primary_field** パラメーターが設定されていますが、値が列挙されたどのフィールドの名前でもありません。

- **PartitionKeyException**：

    次の場合に、この例外がスローされます。

    - **partition_key_field** パラメーターが設定されていますが、値が文字列ではありません。

    - **partition_key_field** パラメーターが設定されていますが、値が列挙されたどのフィールドの名前でもありません。

- **AutoIDException**：

    - **auto_id** パラメーターが設定されていますが、値がブール値ではない場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType

# Define fields in a schema
primary_key = FieldSchema(
    name="id",
    dtype=DataType.INT64,
    is_primary=True,
)

vector = FieldSchema(
    name="vector",
    dtype=DataType.FLOAT_VECTOR,
    dim=768
)

# Construct a schema with the predefined fields
schema = CollectionSchema(
    fields=[primary_key, vector],
    description="example_schema"
)
```

## メソッド\{#methods}

以下は、`CollectionSchema` クラスのメソッドです：
