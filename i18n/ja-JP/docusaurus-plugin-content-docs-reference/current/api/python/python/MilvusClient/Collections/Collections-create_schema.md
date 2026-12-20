---
title: "create_schema() | Python"
slug: /python/python/Collections-create_schema
sidebar_label: "create_schema()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、コレクションスキーマを作成します。 | Python"
type: docx
token: Er8vdVepxoqhPFxVyZUcxSHMnqe
sidebar_position: 6
keywords: 
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - zilliz
  - zilliz cloud
  - クラウド
  - create_schema()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_schema()

この操作は、コレクションスキーマを作成します。

## リクエスト構文\{#request-syntax}

```python
MilvusClient.create_schema(**kwargs) -> CollectionSchema
```

<Admonition type="info" icon="📘" title="Notes">

これはクラスメソッドです。このメソッドは、次のように呼び出してください：`MilvusClient.create_schema()`。

</Admonition>

**パラメーター：**

- **kwargs**

    - **auto_id** (*bool*)

        プライマリフィールドを自動インクリメントするかどうかです。

        **True** に設定すると、プライマリフィールドが自動インクリメントされます。この場合、エラーを防ぐため、挿入するデータにプライマリフィールドを含めないでください。

    - **enable_dynamic_field** (*bool*)

        対象コレクションに挿入するデータに、コレクションのスキーマで定義されていないフィールドが含まれている場合に、Milvus が未定義フィールドの値を動的フィールドに保存することを許可するかどうかです。

        **True** に設定すると、Milvus は **&#36;meta** というフィールドを作成し、挿入されるデータの未定義フィールドとその値を格納します。

        <Admonition type="info" icon="📘" title="Notes">
        
        対象コレクションに挿入するデータに、コレクションのスキーマで定義されていないフィールドが含まれている場合、それらのフィールドは、**&#36;meta** という名前の予約済み動的フィールドにキーと値のペアとして保存されます。

        </Admonition>

    - **primary_field** (*str*)

        プライマリフィールドの名前です。

    - **partition_key_field** (*str*)

        パーティションキーとして機能するフィールドの名前です。

        これを設定すると、Milvus が現在のコレクション内のすべてのパーティションを管理するようになります。

        このパラメーターは Milvus Lite には適用されません。Milvus Lite の制限の詳細については、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

        <Admonition type="info" icon="📘" title="Notes">
        
        フィールドがパーティションキーとして指定されると、Milvus は挿入された各エンティティのパーティションキー値に基づいてハッシュを計算し、それに応じて対象コレクションのパーティションにエンティティを保存します。
        
        これは、パーティション指向のマルチテナンシーなど、特定のキーに基づくデータ分離を実装する場合に特に役立ちます。

        </Admonition>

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

**戻り値の型：**

*[CollectionSchema](./CollectionSchema-CollectionSchema)*

**戻り値：**

**[CollectionSchema](./CollectionSchema-CollectionSchema)** オブジェクトです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#examples}

- マネージドコレクションのスキーマ

    ```python
    from pymilvus import MilvusClient, DataType
    
    # 1. Create a schema
    schema = MilvusClient.create_schema(
        auto_id=False,
        enable_dynamic_field=False,
    )
    
    # 2. Add fields to schema
    schema.add_field(field_name="my_id", datatype=DataType.INT64, is_primary=True)
    
    # {
    #     'auto_id': False, 
    #     'description': '', 
    #     'fields': [
    #         {
    #             'name': 'my_id', 
    #             'description': '', 
    #             'type': <DataType.INT64: 5>, 
    #             'is_primary': True, 
    #             'auto_id': False
    #         }
    #     ]
    # }
    
    schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)
    
    # {
    #     'auto_id': False, 
    #     'description': '', 
    #     'fields': [
    #         {
    #             'name': 'my_id', 
    #             'description': '', 
    #             'type': <DataType.INT64: 5>, 
    #             'is_primary': True, 
    #             'auto_id': False
    #         }, 
    #         {
    #             'name': 'my_vector', 
    #             'description': '', 
    #             'type': <DataType.FLOAT_VECTOR: 101>, 
    #             'params': {
    #                 'dim': 5
    #             }
    #         }        
    #     ]
    # }
    ```

- 外部コレクションのスキーマ

    ```python
    schema = MilvusClient.create_schema(
        external_source='s3://my_bucket/path/to/a/folder/',
        external_spec='{"format": "parquet"}'
    )
    
    schema.add_field(
        field_name="product_id",
        datatype=DataType.INT64,
        # highlight-next
        external_field="id" # field name in the external data file
    )
    schema.add_field(
        field_name="product_name",
        datatype=DataType.VARCHAR,
        max_length=512,
        # highlight-next
        external_field="name"
    )
    schema.add_field(
        field_name="embedding",
        datatype=DataType.FLOAT_VECTOR,
        dim=768,
        # highlight-next
        external_field="vector"
    )
    ```
