---
title: "create_collection() | Python"
slug: /python/python/Collections-create_collection
sidebar_label: "create_collection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、クイックセットアップまたはカスタムセットアップの 2つの異なる方法でコレクションを作成できます。 | Python"
type: docx
token: NbYidGUPcokra9xJ6IAcUNLEn9f
sidebar_position: 5
keywords: 
  - 画像類似検索
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - create_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_collection()

この操作では、クイックセットアップまたはカスタムセットアップの 2つの異なる方法でコレクションを作成できます。

## リクエスト構文\{#request-syntax}

```python
create_collection(
    collection_name: str,
    dimension: Optional[int] = None,
    primary_field_name: str = "id",
    id_type: str = "int",
    vector_field_name: str = "vector",
    metric_type: str = "COSINE",
    auto_id: bool = False,
    timeout: Optional[float] = None,
    schema: Optional[CollectionSchema] = None, # Used for custom setup
    index_params: Optional[IndexParams] = None, # Used for custom setup
    **kwargs,
) -> None
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    作成するコレクションの名前です。

- **dimension** (*int*)

    ベクトル埋め込みを保持するコレクションフィールドの次元です。

    値は通常、ベクトル埋め込みを生成するために使用するモデルによって決まり、1 より大きい整数である必要があります。

    このパラメーターはコレクションのクイックセットアップ用であり、**スキーマ** が **None** でなく、スキーマ内のフィールドの **dim** が正の整数に設定されている場合は無視されます。

- **primary_field_name** (*str*)

    このコレクションのプライマリフィールドの名前です。

    値は既定で **id** です。任意の名前を使用できます。カスタムスキーマを使用してコレクションを設定する場合は、このパラメーターをスキップしてください。

    このパラメーターはコレクションのクイックセットアップ用であり、**スキーマ** が **None** でなく、スキーマ内のフィールドの **is_primary** が **True** に設定されている場合は無視されます。

- **id_type** (*[DataType](./Collections-DataType)*)

    このコレクションのプライマリフィールドのデータ型です。

    値は既定で **DataType.INT64** です。指定可能な値は **DataType.INT64** および **DataType.VARCHAR** です。

    このパラメーターはコレクションのクイックセットアップ用であり、**スキーマ** が **None** でない場合は無視されます。

- **vector_field_name** (*str*)

    ベクトル埋め込みを保持するコレクションフィールドの名前です。

    値は既定で **vector**（ベクトル）です。任意の名前を使用できます。

    このパラメーターはコレクションのクイックセットアップ用であり、**スキーマ** が **None** でない場合は無視されます。

- **metric_type** (*str*)

    ベクトル埋め込み間の類似性を測定するためにこのコレクションで使用されるアルゴリズムです。

    値は既定で **COSINE** です。指定可能な値は **L2**、**IP**、**COSINE** です。これらのメトリクスタイプの詳細については、[Similarity Metrics](https://milvus.io/docs/metric.md) を参照してください。

    このパラメーターはコレクションのクイックセットアップ用であり、**スキーマ** が **None** でない場合は無視されます。

- **auto_id** (*bool*)

    このコレクションにデータを挿入したときにプライマリフィールドを自動的にインクリメントするかどうかです。

    値は既定で **False** です。これを **True** に設定すると、プライマリフィールドが自動的にインクリメントされます。この場合、エラーを防ぐため、挿入するデータにプライマリフィールドを含めないでください。自動生成される ID は固定長であり、変更できません。

    このパラメーターはコレクションのクイックセットアップ用であり、**スキーマ** が **None** でない場合は無視されます。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、何らかの応答が返るかエラーが発生した時点でこの操作がタイムアウトすることを示します。

- **スキーマ** (*[CollectionSchema](./CollectionSchema-CollectionSchema)* | *None*)

    このコレクションのスキーマです。

    これを **None** に設定すると、このコレクションがクイックセットアップ方式で作成されることを示します。

    カスタムスキーマを使用してコレクションを設定するには、**[CollectionSchema](./CollectionSchema-CollectionSchema)** オブジェクトを作成し、ここで参照する必要があります。この場合、Milvus はリクエストに含まれるその他のスキーマ関連設定をすべて無視します。

- **index_params** (*IndexParams* | *None*)

    このコレクションのベクトルフィールドにインデックスを構築するためのパラメーターです。カスタムスキーマを使用してコレクションを設定し、そのコレクションをメモリに自動的にロードするには、**IndexParams** オブジェクトを作成してここで参照する必要があります。

    このコレクションのベクトルフィールドには、少なくとも 1つのインデックスを追加する必要があります。インデックスパラメーターを後で設定する場合は、このパラメーターをスキップすることもできます。

- **kwargs**

    - **enable_dynamic_field** (*bool*)

        **&#36;meta** という名前の予約済み JSON フィールドを使用して、未定義のフィールドとその値をキーと値のペアで格納するかどうかです。

        値は既定で **True** です。これは **&#36;meta** フィールドが使用されることを示します。

        このパラメーターは、**スキーマ** が **None** でない場合は無視されます。

    - **num_shards** (*int*)

        このコレクションの作成と同時に作成するシャードの数です。

        値は既定で **1** です。これは、このコレクションと同時に 1つのシャードが作成されることを示します。

        このパラメーターは Milvus Lite には適用されません。Milvus Lite の制限の詳細については、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

        <Admonition type="info" icon="📘" title="Notes">
        
        シャーディングとは、書き込み操作を異なるノードに分散し、データ書き込み時に Milvus クラスターの並列コンピューティング能力を最大限に活用することです。
        
        既定では、1つのコレクションに 1つのシャードが含まれます。

        </Admonition>

    - **partition_key_field** (*str*)

        パーティションキーとして機能するフィールドの名前です。各コレクションには 1つのパーティションキーを設定できます。

        このパラメーターは、**スキーマ** が **None** でなく、スキーマ内のフィールドの **is_partition_key** が **True** に設定されている場合は無視されます。

        このパラメーターは Milvus Lite には適用されません。Milvus Lite の制限の詳細については、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

        <Admonition type="info" icon="📘" title="Notes">
        
        パーティション指向のマルチテナンシーを容易にするには、フィールドをパーティションキーフィールドとして設定します。これにより、Milvus はフィールド値をハッシュ化し、エンティティを指定した数のパーティションに分散します。
        
        エンティティを取得するときは、特定のフィールド値のエンティティを除外するために、パーティションキーフィールドをブール式で使用するようにしてください。
        
        詳細については、[Use Partition Key](https://milvus.io/docs/use-partition-key) および [Multi-tenancy](https://milvus.io/docs/multi_tenancy.md) を参照してください。

        </Admonition>

    - **partition_key_isolation** (*bool*)

        パーティションキーに対するスカラーフィルタリングの検索パフォーマンスをさらに向上させるために、パーティションキー分離を有効にするかどうかです。詳細については、[Use Partition Key Isolation](https://milvus.io/docs/use-partition-key.md#Use-Partition-Key-Isolation) を参照してください。

    - **num_partitions** (*int*)

        パーティションキー機能用に作成するパーティションの数です。

        値は既定で **64** です。これは、このコレクションと同時に 64 個のパーティションが作成されることを示します。このパラメーターは、**partition_key_field** がフィールド名に設定されている場合に適用されます。

    - **consistency_level** (*int* | *str*)

        対象コレクションの整合性レベルです。

        値は既定で **Bounded**（**2**）で、指定可能な値は **Strong**（**0**）、**Session**（**1**）、**Bounded**（**2**）、**Eventually**（**3**）です。

        Milvus Lite を実行する場合、このパラメーターに指定できる有効な値は **Strong** のみです。Milvus Lite の制限の詳細については、[Run Milvus Lite](https://milvus.io/docs/milvus_lite.md) を参照してください。

        <Admonition type="info" icon="📘" title="Notes">
        
        分散データベースにおける整合性とは、特定の時点でデータの書き込みまたは読み取りを行う際に、すべてのノードまたはレプリカが同じデータビューを持つことを保証する特性を指します。
        
        Milvus は、**Strong**、**Bounded Staleness**、**Session**、**Eventually** の 4つの整合性レベルをサポートしています。Milvus の既定の整合性レベルは **Bounded Staleness** です。
        
        ベクトル類似性検索またはクエリを実行する際に整合性レベルを簡単に調整し、アプリケーションに最適な設定にできます。

        </Admonition>

    - **properties** (*dict*)

        コレクションの追加プロパティをキーと値のペアで指定します。

        - **collection.ttl.seconds** (*int*)

            コレクション単位の time-to-live（TTL）（秒）です。

        - **ttl_field** (*str*)

            エンティティレベルの TTL 有効期限の論理タイムスタンプとして使用する `TIMESTAMPTZ` フィールドの名前です。

        - **mmap.enabled** (*bool*)

            コレクション内のすべてのフィールドの生データとインデックスに対して mmap を有効にするかどうかです。

        - **partitionkey.isolation** (bool)

            パーティションキー分離を有効にするかどうかです。詳細については、[Use Partition Key](https://milvus.io/docs/use-partition-key.md) を参照してください。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **PrimaryKeyException**

    プライマリフィールドのデータ型が整数または文字列でない場合に、この例外がスローされます。

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生した場合に、この例外がスローされます。

## 例\{#examples}

### Milvus クライアントをセットアップする\{#set-up-a-milvus-client}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)
```

### コレクションを作成する\{#create-a-collection}

クイックセットアップまたはカスタムセットアップのいずれかを、次のように選択できます。

- **クイックセットアップ**

    クイックセットアップで作成するコレクションには、プライマリフィールドとベクトルフィールドの 2つの必須フィールドがあります。また、未定義のフィールドとその値をキーと値のペアで動的フィールドに挿入することもできます。

    ```python
    client.create_collection(
        collection_name="test_collection", 
        dimension=5
    )
    ```

    上記の設定では、次のようになります。

    - プライマリフィールドとベクトルフィールドは、既定の名前 **id** と **vector**（ベクトル）を使用します。

    - メトリクスタイプも既定値（**COSINE**）に設定されます。

    - プライマリフィールドは整数を受け入れ、自動的にはインクリメントされません。

    - **&#36;meta** という名前の予約済み JSON フィールドは、スキーマで定義されていないフィールドとその値を格納するために使用されます。

    プライマリフィールドとベクトルフィールドの名前を変更し、メトリクスタイプを変更できます。さらに、プライマリフィールドを自動的にインクリメントするように設定することもできます。

    ```python
    client.create_collection(
        collection_name="quick_setup",
        dimension=5,
        primary_field_name="my_id",
        id_type="string",
        vector_field_name="my_vector",
        metric_type="L2",
        auto_id=True,
        max_length=512
    )
    ```

    上記のコードでは、コレクションが作成され、インデックスが作成され、メモリにロードされます。

- **インデックスパラメーターを使用したカスタムセットアップ**

    カスタムセットアップでは、スキーマとインデックスパラメーターを事前に作成します。

    ```python
    from pymilvus import MilvusClient, DataType
    
    # 1. Create schema
    schema = MilvusClient.create_schema(
        auto_id=False,
        enable_dynamic_field=False,
    )
    
    # 2. Add fields to schema
    schema.add_field(field_name="my_id", datatype=DataType.INT64, is_primary=True)
    schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)
    
    # 3. Prepare index parameters
    index_params = client.prepare_index_params()
    
    # 4. Add indexes
    index_params.add_index(
        field_name="my_id",
        index_type="STL_SORT"
    )
    
    index_params.add_index(
        field_name="my_vector", 
        index_type="AUTOINDEX",
        metric_type="L2",
        params={"nlist": 1024}
    )
    
    # 5. Create a collection
    client.create_collection(
        collection_name="customized_setup",
        schema=schema,
        index_params=index_params
    )
    ```

    上記のコードでは、コレクションが作成され、インデックスが作成され、メモリにロードされます。

- **インデックスパラメーターを使用しないカスタムセットアップ**

    ```python
    from pymilvus import MilvusClient, DataType
    
    # 1. Create schema
    schema = MilvusClient.create_schema(
        auto_id=False,
        enable_dynamic_field=False,
    )
    
    # 2. Add fields to schema
    schema.add_field(field_name="my_id", datatype=DataType.INT64, is_primary=True)
    schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)
    
    # 3. Create a collection
    client.create_collection(
        collection_name="customized_setup",
        schema=schema
    )
    ```

    上記のコードでは、コレクションも作成されます。ただし、`index_param` がない場合、コレクション内のデータにはインデックスが作成されず、メモリにもロードされません。

- **外部コレクションを作成する**

    ```python
    from pymilvus import MilvusClient, DataType
    
    # connect the database
    client = MilvusClient(
        uri="YOUR_CLUSTER_ENDPOINT",
        token="YOUR_CLUSTER_TOKEN"
    )
    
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
    
    client.use_database(
        db_name="my_database"
    )
    # create the collection
    client.create_collection(
        collection_name="test_collection",
        schema=schema
    )
    
    index_params = client.prepare_index_params()
    # Add indexes
    index_params.add_index(
        field_name="embedding",
        index_type="AUTOINDEX",
        metric_type="COSINE"
    )
    index_params.add_index(
        field_name="product_name",
        index_type="AUTOINDEX"
    )
    client.create_index(
        db_name="my_database",
        collection_name="test_collection",
        index_params=index_params
    )
    
    job_id = client.refresh_external_collection(
        db_name="my_database",
        collection_name="test_collection"
    )
    while True:
        progress = client.get_refresh_external_collection_progress(job_id=job_id)
        print(f"  {progress.state}: {progress.progress}%")
        if progress.state == "RefreshCompleted":
            elapsed = progress.end_time - progress.start_time
            print(f"  Completed in {elapsed}ms")
            break
        elif progress.state == "RefreshFailed":
            print(f"  Failed: {progress.reason}")
            break
        time.sleep(2)
    ```
