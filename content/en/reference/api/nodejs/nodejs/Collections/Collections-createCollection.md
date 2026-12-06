---
title: "createCollection() | Node.js"
slug: /node/node/Collections-createCollection
sidebar_label: "createCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation creates a collection either with default or customized settings. | Node.js"
type: docx
token: KPZZd2TiAodSeWxUdlJciHGcnbg
sidebar_position: 5
keywords: 
  - Video similarity search
  - Vector retrieval
  - Audio similarity search
  - Elastic vector database
  - zilliz
  - zilliz cloud
  - cloud
  - createCollection()
  - nodejs30
displayed_sidebar: nodeSidebar

---

import Admonition from '@theme/Admonition';

# createCollection()

This operation creates a collection either with default or customized settings. 

```javascript
await milvusClient.createCollection(data)
```

## Request Syntax\{#request-syntax}

This method has the following alternatives.

### With CreateColReq\{#with-createcolreq}

Using this request body, you can create a collection by simply setting the collection name and dimension of the vector field.

```javascript
await milvusClient.createCollection({
    db_name?: string
    collection_name: string;
    dimension: number;
    auto_id?: boolean;
    consistency_level?: "Strong" | "Session" | "Bounded" | "Eventually" | "Customized";
    description?: string;
    enable_dynamic_field?: boolean;
    enableDynamicField?: boolean;
    id_type?: Int64 | VarChar;
    index_params?: CreateIndexParam;
    metric_type?: string | MetricType;
    primary_field_name?: string;
    vector_field_name?: string;
    timeout?: number;
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database to which the target collection belongs.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of the collection to create.

- **dimension** (*number*) -

    **[REQUIRED]**

    The dimensionality of the vector embeddings. The value should be an integer greater than 1. Skip this if you need to customize the collection schema.

- **auto_id** (*boolean*) - 

    Whether the primary field automatically increments upon data insertions into this collection.

    The value defaults to **False**. Setting this to **True** makes the primary field automatically increment. In this case, the primary field should not be included in the data to insert to avoid errors. The auto-generated IDs have a fixed length and cannot be altered.

    This parameter is designed for the quick setup of a collection and will be ignored if **schema** is not **None**.

- **consistency_level** (*string*)

    The consistency level of the target collection.

    The value defaults to **Bounded** with options of **Strong**, **Bounded**, **Session**,  **Eventually**, and **Customized**.

    <Admonition type="info" icon="📘" title="Notes">
    
    Consistency in a distributed database specifically refers to the property that ensures every node or replica has the same view of data when writing or reading data at a given time.
    
    Milvus supports four consistency levels: **Strong**, **Bounded Staleness**, **Session**, and **Eventually**. The default consistency level in Milvus is **Bounded Staleness**.
    
    You can easily tune the consistency level when conducting a vector similarity search or query to make it best suit your application.

    </Admonition>

- **description** (*string)* -

    The description of the collection to create.

- **enable_dynamic_field** (*boolean)* -

    Whether to use a reserved JSON field named **&#36;meta** to store undefined fields and their values in key-value pairs.

    The value defaults to **True**, indicating that the meta field is used.

- **enableDynamicField** (*boolean)* -

    An alias of **enable_dynamic_field**.

- **id_type** (*Int64* | *VarChar*) -

    The data type of the primary field.

- **index_params** (*CreateIndexParam*) -

    The index parameters for the collection to create.

- **metric_type** (*string* | *MetricType*) -

    The metric type determines how similarities between vector embeddings are measured.

- **primary_field_name** (*string*) -

    The custom name of the primary field.

- **vector_field_name** (*string*) -

    The custom name of the vector field.

- **timeout** (number) -

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response returns or error occurs.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database to which the target collection belongs.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the collection to create.

- **dimension** (*number*)

    **[REQUIRED]**

    The dimensionality of the vector embeddings. The value should be an integer greater than 1. Skip this if you need to customize the collection schema.

- **auto_id** (*boolean*)

    Whether the primary field automatically increments upon data insertions into this collection.

    The value defaults to **False**. Setting this to **True** makes the primary field automatically increment. In this case, the primary field should not be included in the data to insert to avoid errors. The auto-generated IDs have a fixed length and cannot be altered.

    This parameter is designed for the quick setup of a collection and will be ignored if **schema** is not **None**.

- **consistency_level** (*string*)

    The consistency level of the target collection.

    The value defaults to **Bounded** with options of **Strong**, **Bounded**, **Session**,  **Eventually**, and **Customized**.

    <Admonition type="info" icon="📘" title="Notes">
    
    Consistency in a distributed database specifically refers to the property that ensures every node or replica has the same view of data when writing or reading data at a given time.
    
    Milvus supports four consistency levels: **Strong**, **Bounded Staleness**, **Session**, and **Eventually**. The default consistency level in Milvus is **Bounded Staleness**.
    
    You can easily tune the consistency level when conducting a vector similarity search or query to make it best suit your application.

    </Admonition>

- **description** (*string)*

    The description of the collection to create.

- **enable_dynamic_field** (*boolean)*

    Whether to use a reserved JSON field named **&#36;meta** to store undefined fields and their values in key-value pairs.

    The value defaults to **True**, indicating that the meta field is used.

- **enableDynamicField** (*boolean)*

    An alias of **enable_dynamic_field**.

- **id_type** (*Int64* | *VarChar*)

    The data type of the primary field.

- **index_params** (*CreateIndexParam*)

    The index parameters for the collection to create.

- **metric_type** (*string* | *MetricType*)

    The metric type determines how similarities between vector embeddings are measured.

- **primary_field_name** (*string*)

    The custom name of the primary field.

- **vector_field_name** (*string*)

    The custom name of the vector field.

- **timeout** (number)

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response returns or error occurs.

</NextChannel>

### With CreateCollectionReq\{#with-createcollectionreq}

Using this request body, you can customize the schema settings of the collection.

```javascript
await milvusClient.createCollection({
   db_name?: string,
   collection_name: string,
   consistency_level: string,
   description: string,
   enable_dynamic_field: boolean,
   fields?: FieldType[],
   schema: [
     {
       name: string,
       description: "vector field",
       data_type: DataType.FloatVector,
       element_type?: DataType,
       is_primary_key?: boolean,
       is_partition_key?: boolean,
       is_function_output?: boolean,
       is_clustering_key?: boolean,
       type_params: {
         dim: number,
         max_length: number,
         max_capacity: number,
         analyzer_params: Record<String, any>,
         enable_analyzer: boolean,
         enable_match: boolean,
         multi_analyzer_params: Record<String, any>,
         'mmap.enabled': boolean
       },
       autoID?: boolean,
       nullable: boolean,
       default_value: number | string
     }
   ],
   functions: [
      {
        name: string,
        description: string,
        type: FunctionType,
        input_field_names: string[],
        output_field_names: string[],
        params: Record<string, any>,
      },
   ],
   num_partitions?: number,
   partition_key_field?: string,
   clustering_key_field?: string,
   shards_num?: number,
   properties?: Properties,
   timeout?: number,
   external_source?: string;
   external_spec?: string;
   file_resource_ids?: Array<number | string>;
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database to which the target collection belongs.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of the collection to create.

- **consistency_level** (*string*)

    The consistency level of the target collection.

    The value defaults to **Bounded** with options of **Strong**, **Bounded**, **Session**,  **Eventually**, and **Customized**.

    <Admonition type="info" icon="📘" title="Notes">
    
    Consistency in a distributed database specifically refers to the property that ensures every node or replica has the same view of data when writing or reading data at a given time.
    
    Milvus supports four consistency levels: **Strong**, **Bounded Staleness**, **Session**, and **Eventually**. The default consistency level in Milvus is **Bounded Staleness**.
    
    You can easily tune the consistency level when conducting a vector similarity search or query to make it best suit your application.

    </Admonition>

- **description** (*string)* -

    The description of the collection to create.

- **enable_dynamic_field** (*boolean)* -

    Whether to use a reserved JSON field named **&#36;meta** to store undefined fields and their values in key-value pairs.

    The value defaults to **True**, indicating that the meta field is used.

- **schema** (*[FieldType](./Collections-FieldType)[]*) -

    The schema of the collection as a list of field definitions.

- **fields** (*[FieldType](./Collections-FieldType)[]*) -

    An alternative to **schema** that lists the fields of the collection as a list of field definitions.

- **functions** (*[FunctionObject](./Collections-FunctionObject)[]*)

    Converts data into vector embeddings. This function will be added to the schema of a collection.

    - **name** (*string*)

        The name of the function. This identifier is used to reference the function within queries and collections.

    - **description** (*string*)

        A brief description of the function’s purpose. This can be useful for documentation or clarity in larger projects and defaults to an empty string.

    - **type** (*[FunctionType](./Collections-FunctionType)*)

        The type of function for processing raw data. Possible values:

        - `FunctionType.BM25`: Uses the BM25 algorithm for generating sparse embeddings from a `VARCHAR` field.

    - **input_field_names** (*string[]*)

        The name of the field containing the raw data that requires conversion to vector representation. For functions using `FunctionType.BM25`, this parameter accepts only one field name.

    - **output_field_names** (*string[]*)

        The name of the field where the generated embeddings will be stored. This should correspond to a vector field defined in the collection schema. For functions using `FunctionType.BM25`, this parameter accepts only one field name.

- **num_partitions** (*number)* -

    The number of partitions to create in the collection.

    <Admonition type="info" icon="📘" title="Notes">
    
    Data partitioning is a technique used to organize data based on certain criteria. With data partitioning, you can create, load, release, and drop partitions separately, as well as conduct searches and queries within them.

    </Admonition>

- **partition_key_field** (*string*) -

    The name of the field that serves as the partition key.

    <Admonition type="info" icon="📘" title="Notes">
    
    Partition key are used to store entities into different partitions based on their key values. In other words, a partition key groups entities with the same key together and irrelevant partitions can avoid being scanned when you filter by the key field. Partition keys can greatly speed up query performance compared to traditional filtering methods.

    </Admonition>

- **clustering_key_field** (*string*) -

    The name of the field that serves as the clustering key.

    <Admonition type="info" icon="📘" title="Notes">
    
    Clustering Compaction is a feature in Milvus that redistributes entities among segments in a collection based on the values in a scalar field. To enable this feature, you first need to select a scalar field as the clustering key. This allows Milvus to redistribute entities into a segment when their clustering key values fall within a specific range. When you trigger a clustering compaction, Milvus generates/updates a global index called PartitionStats, which records the mapping relationship between segments and clustering key values.

    </Admonition>

- **shards_num** (*number)* -

    The number of shards to create along with the creation of this collection. 

    The value defaults to **1**, indicating that one shard is to be created along with this collection.

    <Admonition type="info" icon="📘" title="Notes">
    
    Sharding refers to distributing write operations to different nodes to make the most of the parallel computing potential of a Milvus cluster for writing data.
    
    By default, a collection contains one shard.

    </Admonition>

- **properties** (Record&lt;string, string | number | boolean&gt;) 

    The extra properties of the collection in key-value pairs. Possible values are:

    - **collection.ttl.seconds** (*number*) -

        The time-to-live duration for the current collection in seconds.

    - **mmap.enabled** (*boolean*) -

        Whether to enable mmap collection-wide.

    - **partitionkey.isolation** (*boolean*) -

        Whether to enable partition key isolation.

    - **dynamicfield.enabled** (*boolean*) -

        Whether to enable the dynamic field.

    - **allow_insert_auto_id** (*boolean*) -

        Whether to allow primary key insertion when autoID is enabled.

- **timeout** (*float* | *None*) -

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response returns or error occurs.

- **external_source** (*string*) -

    The external source path. This applies to the creation of external collections.

    On Zilliz Cloud, `external_source` accepts two schemes: `volume://<volume_name>/<path>` and `milvus://<instance_id>/<db_name>/<collection_name>`. The `milvus://` scheme points to a collection on another cluster compatible with Milvus v3.0.x in the same project and region; the scheme must be lowercase, all three segments are required, and a single trailing slash is tolerated. It is required when creating an external collection.

- **external_spec** (*string*) -

    The external spec configuration. This applies to the creation of external collections.

    On Zilliz Cloud, `external_spec` is optional when creating an external collection: for a `milvus://` source, omitting it defaults `format` to `milvus-table`; for other sources, provide the spec with the matching `format` (`parquet`, `vortex`, `lance-table`, `iceberg-table`).

- **file_resource_ids** (*Array&lt;number | string&gt;*) -

    The external file resource IDs. This applies to the creation of external collections.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database to which the target collection belongs.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the collection to create.

- **consistency_level** (*string*)

    The consistency level of the target collection.

    The value defaults to **Bounded** with options of **Strong**, **Bounded**, **Session**,  **Eventually**, and **Customized**.

    <Admonition type="info" icon="📘" title="Notes">
    
    Consistency in a distributed database specifically refers to the property that ensures every node or replica has the same view of data when writing or reading data at a given time.
    
    Milvus supports four consistency levels: **Strong**, **Bounded Staleness**, **Session**, and **Eventually**. The default consistency level in Milvus is **Bounded Staleness**.
    
    You can easily tune the consistency level when conducting a vector similarity search or query to make it best suit your application.

    </Admonition>

- **description** (*string)*

    The description of the collection to create.

- **enable_dynamic_field** (*boolean)*

    Whether to use a reserved JSON field named **&#36;meta** to store undefined fields and their values in key-value pairs.

    The value defaults to **True**, indicating that the meta field is used.

- **schema** (*[FieldType](./Collections-FieldType)[]*)

    The schema of the collection as a list of field definitions.

- **fields** (*[FieldType](./Collections-FieldType)[]*)

    An alternative to **schema** that lists the fields of the collection as a list of field definitions.

- **functions** (*[FunctionObject](./Collections-FunctionObject)[]*)

    Converts data into vector embeddings. This function will be added to the schema of a collection.

    - **name** (*string*)

        The name of the function. This identifier is used to reference the function within queries and collections.

    - **description** (*string*)

        A brief description of the function’s purpose. This can be useful for documentation or clarity in larger projects and defaults to an empty string.

    - **type** (*[FunctionType](./Collections-FunctionType)*)

        The type of function for processing raw data. Possible values:

        - `FunctionType.BM25`: Uses the BM25 algorithm for generating sparse embeddings from a `VARCHAR` field.

    - **input_field_names** (*string[]*)

        The name of the field containing the raw data that requires conversion to vector representation. For functions using `FunctionType.BM25`, this parameter accepts only one field name.

    - **output_field_names** (*string[]*)

        The name of the field where the generated embeddings will be stored. This should correspond to a vector field defined in the collection schema. For functions using `FunctionType.BM25`, this parameter accepts only one field name.

- **num_partitions** (*number)*

    The number of partitions to create in the collection.

    <Admonition type="info" icon="📘" title="Notes">
    
    Data partitioning is a technique used to organize data based on certain criteria. With data partitioning, you can create, load, release, and drop partitions separately, as well as conduct searches and queries within them.

    </Admonition>

- **partition_key_field** (*string*)

    The name of the field that serves as the partition key.

    <Admonition type="info" icon="📘" title="Notes">
    
    Partition key are used to store entities into different partitions based on their key values. In other words, a partition key groups entities with the same key together and irrelevant partitions can avoid being scanned when you filter by the key field. Partition keys can greatly speed up query performance compared to traditional filtering methods.

    </Admonition>

- **clustering_key_field** (*string*)

    The name of the field that serves as the clustering key.

    <Admonition type="info" icon="📘" title="Notes">
    
    Clustering Compaction is a feature in Milvus that redistributes entities among segments in a collection based on the values in a scalar field. To enable this feature, you first need to select a scalar field as the clustering key. This allows Milvus to redistribute entities into a segment when their clustering key values fall within a specific range. When you trigger a clustering compaction, Milvus generates/updates a global index called PartitionStats, which records the mapping relationship between segments and clustering key values.

    </Admonition>

- **shards_num** (*number)*

    The number of shards to create along with the creation of this collection. 

    The value defaults to **1**, indicating that one shard is to be created along with this collection.

    <Admonition type="info" icon="📘" title="Notes">
    
    Sharding refers to distributing write operations to different nodes to make the most of the parallel computing potential of a Milvus cluster for writing data.
    
    By default, a collection contains one shard.

    </Admonition>

- **properties** (Record&lt;string, string | number | boolean&gt;) 

    The extra properties of the collection in key-value pairs. Possible values are:

    - **collection.ttl.seconds** (*number*)

        The time-to-live duration for the current collection in seconds.

    - **mmap.enabled** (*boolean*)

        Whether to enable mmap collection-wide.

    - **partitionkey.isolation** (*boolean*)

        Whether to enable partition key isolation.

    - **dynamicfield.enabled** (*boolean*)

        Whether to enable the dynamic field.

    - **allow_insert_auto_id** (*boolean*)

        Whether to allow primary key insertion when autoID is enabled.

- **timeout** (*float* | *None*)

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response returns or error occurs.

- **external_source** (*string*)

    The external source path. This applies to the creation of external collections.

    On Zilliz Cloud, `external_source` accepts two schemes: `volume://<volume_name>/<path>` and `milvus://<instance_id>/<db_name>/<collection_name>`. The `milvus://` scheme points to a collection on another cluster compatible with Milvus v3.0.x in the same project and region; the scheme must be lowercase, all three segments are required, and a single trailing slash is tolerated. It is required when creating an external collection.

- **external_spec** (*string*)

    The external spec configuration. This applies to the creation of external collections.

    The spec is a JSON string of secondary parameters such as `format`. Possible `format` values are `parquet`, `vortex`, `lance-table`, `iceberg-table`, and `milvus-table`. For `milvus-table`, set `external_source` to a Milvus snapshot metadata JSON path, for example `s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`.

    On Zilliz Cloud, `external_spec` is optional when creating an external collection: for a `milvus://` source, omitting it defaults `format` to `milvus-table`; for other sources, provide the spec with the matching `format` (`parquet`, `vortex`, `lance-table`, `iceberg-table`).

- **file_resource_ids** (*Array&lt;number | string&gt;*)

    The external file resource IDs. This applies to the creation of external collections.

</NextChannel>

### With CreateColWithSchemaAndIndexParamsReq\{#with-createcolwithschemaandindexparamsreq}

Using this request body, you can customize the schema and index settings of the collection. Upon creation, the collection is automatically loaded.

```javascript
await milvusClient.createCollection({
   db_name?: string,
   collection_name: string,
   consistency_level: string,
   description: string,
   enable_dynamic_field: boolean,
   fields?: FieldType[],
   schema: [
     {
       name: string,
       description: "vector field",
       data_type: DataType.FloatVector,
       element_type?: DataType,
       is_primary_key?: boolean,
       is_partition_key?: boolean,
       is_function_output?: boolean,
       is_clustering_key?: boolean,
       type_params: {
         dim: number,
         max_length: number,
         max_capacity: number,
         analyzer_params: Record<String, any>,
         enable_analyzer: boolean,
         enable_match: boolean,
         multi_analyzer_params: Record<String, any>,
         'mmap.enabled': boolean
       },
       nullable: boolean,
       default_value: number | string
     }
   ],
   functions: [
      {
        name: string,
        description: string,
        type: FunctionType,
        input_field_names: string[],
        output_field_names: string[],
        params: Record<string, any>,
      },
   ],
   num_partitions?: number,
   partition_key_field?: string,
   shards_num?: number,
   properties?: Properties,
   index_params: [
     {
       field_name: string,
       index_name?: string,
       index_type: string,
       metric_type?: string,
       params?: keyValueObj
     }     
   ],
   timeout?: number
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database to which the target collection belongs.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of the collection to create.

- **consistency_level** (*string*)

    The consistency level of the target collection.

    The value defaults to **Bounded** with options of **Strong**, **Bounded**, **Session**,  **Eventually**, and **Customized**.

    <Admonition type="info" icon="📘" title="Notes">
    
    Consistency in a distributed database specifically refers to the property that ensures every node or replica has the same view of data when writing or reading data at a given time.
    
    Milvus supports four consistency levels: **Strong**, **Bounded Staleness**, **Session**, and **Eventually**. The default consistency level in Milvus is **Bounded Staleness**.
    
    You can easily tune the consistency level when conducting a vector similarity search or query to make it best suit your application.

    </Admonition>

- **description** (*string)* -

    The description of the collection to create.

- **enable_dynamic_field** (*boolean)* -

    Whether to use a reserved JSON field named **&#36;meta** to store undefined fields and their values in key-value pairs.

    The value defaults to **True**, indicating that the meta field is used.

- **schema** (*[FieldType](./Collections-FieldType)[]*) -

    The schema of the collection as a list of field definitions.

- **fields** (*[FieldType](./Collections-FieldType)[]*) -

    An alternative to **schema** that lists the fields of the collection as a list of field definitions.

- **functions** (*[FunctionObject](./Collections-FunctionObject)[]*)

    Converts data into vector embeddings. This function will be added to the schema of a collection.

    - **name** (*string*)

        The name of the function. This identifier is used to reference the function within queries and collections.

    - **description** (*string*)

        A brief description of the function’s purpose. This can be useful for documentation or clarity in larger projects and defaults to an empty string.

    - **type** (*[FunctionType](./Collections-FunctionType)*)

        The type of function for processing raw data. Possible values:

        - `FunctionType.BM25`: Uses the BM25 algorithm for generating sparse embeddings from a `VARCHAR` field.

    - **input_field_names** (*string[]*)

        The name of the field containing the raw data that requires conversion to vector representation. For functions using `FunctionType.BM25`, this parameter accepts only one field name.

    - **output_field_names** (*string[]*)

        The name of the field where the generated embeddings will be stored. This should correspond to a vector field defined in the collection schema. For functions using `FunctionType.BM25`, this parameter accepts only one field name.

- **num_partitions** (*number)* -

    The number of partitions to create in the collection.

    <Admonition type="info" icon="📘" title="Notes">
    
    Data partitioning is a technique used to organize data based on certain criteria. With data partitioning, you can create, load, release, and drop partitions separately, as well as conduct searches and queries within them.

    </Admonition>

- **partition_key_field** (*string*) -

    The name of the field that serves as the partition key.

    <Admonition type="info" icon="📘" title="Notes">
    
    Partition key are used to store entities into different partitions based on their key values. In other words, a partition key groups entities with the same key together and irrelevant partitions can avoid being scanned when you filter by the key field. Partition keys can greatly speed up query performance compared to traditional filtering methods.

    </Admonition>

- **clustering_key_field** (*string*) -

    The name of the field that serves as the clustering key.

    <Admonition type="info" icon="📘" title="Notes">
    
    Clustering Compaction is a feature in Milvus that redistributes entities among segments in a collection based on the values in a scalar field. To enable this feature, you first need to select a scalar field as the clustering key. This allows Milvus to redistribute entities into a segment when their clustering key values fall within a specific range. When you trigger a clustering compaction, Milvus generates/updates a global index called PartitionStats, which records the mapping relationship between segments and clustering key values.

    </Admonition>

- **shards_num** (*number)* -

    The number of shards to create along with the creation of this collection. 

    The value defaults to **1**, indicating that one shard is to be created along with this collection.

    <Admonition type="info" icon="📘" title="Notes">
    
    Sharding refers to distributing write operations to different nodes to make the most of the parallel computing potential of a Milvus cluster for writing data.
    
    By default, a collection contains one shard.

    </Admonition>

- **properties** (Record&lt;string, string | number | boolean&gt;) 

    The extra properties of the collection in key-value pairs. Possible values are:

    - **collection.ttl.seconds** (*number*) -

        The time-to-live duration for the current collection in seconds.

    - **mmap.enabled** (*boolean*) -

        Whether to enable mmap collection-wide.

    - **partitionkey.isolation** (*boolean*) -

        Whether to enable partition key isolation.

    - **dynamicfield.enabled** (*boolean*) -

        Whether to enable the dynamic field.

    - **allow_insert_auto_id** (*boolean*) -

        Whether to allow primary key insertion when autoID is enabled.

- **index_params** (*CreateIndexSimpleReq[]* | *CreateIndexSimpleReq*)

    The index parameters.

    - **field_name** (*string*) -

        The name of the field to index.

    - **index_name** (*string*) -

        The name of the index file to generate.

    - **index_type** (*string*) -

        The type of index algorithm to use.

    - **metric_type** (*string*) -

        The metric type used to measure similarity between vector embeddings.

    - **params** (*KeyValueObj*) -

        Extra index-related parameters in key-value pairs.

- **timeout** (*number*) -

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response returns or error occurs.

- **external_source** (*string*) -

    The external source path. This applies to the creation of external collections.

    On Zilliz Cloud, `external_source` accepts two schemes: `volume://<volume_name>/<path>` and `milvus://<instance_id>/<db_name>/<collection_name>`. The `milvus://` scheme points to a collection on another cluster compatible with Milvus v3.0.x in the same project and region; the scheme must be lowercase, all three segments are required, and a single trailing slash is tolerated. It is required when creating an external collection.

- **external_spec** (*string*) -

    The external spec configuration. This applies to the creation of external collections.

    On Zilliz Cloud, `external_spec` is optional when creating an external collection: for a `milvus://` source, omitting it defaults `format` to `milvus-table`; for other sources, provide the spec with the matching `format` (`parquet`, `vortex`, `lance-table`, `iceberg-table`).

- **file_resource_ids** (*Array&lt;number | string&gt;*) -

    The external file resource IDs. This applies to the creation of external collections.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database to which the target collection belongs.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the collection to create.

- **consistency_level** (*string*)

    The consistency level of the target collection.

    The value defaults to **Bounded** with options of **Strong**, **Bounded**, **Session**,  **Eventually**, and **Customized**.

    <Admonition type="info" icon="📘" title="Notes">
    
    Consistency in a distributed database specifically refers to the property that ensures every node or replica has the same view of data when writing or reading data at a given time.
    
    Milvus supports four consistency levels: **Strong**, **Bounded Staleness**, **Session**, and **Eventually**. The default consistency level in Milvus is **Bounded Staleness**.
    
    You can easily tune the consistency level when conducting a vector similarity search or query to make it best suit your application.

    </Admonition>

- **description** (*string)*

    The description of the collection to create.

- **enable_dynamic_field** (*boolean)*

    Whether to use a reserved JSON field named **&#36;meta** to store undefined fields and their values in key-value pairs.

    The value defaults to **True**, indicating that the meta field is used.

- **schema** (*[FieldType](./Collections-FieldType)[]*)

    The schema of the collection as a list of field definitions.

- **fields** (*[FieldType](./Collections-FieldType)[]*)

    An alternative to **schema** that lists the fields of the collection as a list of field definitions.

- **functions** (*[FunctionObject](./Collections-FunctionObject)[]*)

    Converts data into vector embeddings. This function will be added to the schema of a collection.

    - **name** (*string*)

        The name of the function. This identifier is used to reference the function within queries and collections.

    - **description** (*string*)

        A brief description of the function’s purpose. This can be useful for documentation or clarity in larger projects and defaults to an empty string.

    - **type** (*[FunctionType](./Collections-FunctionType)*)

        The type of function for processing raw data. Possible values:

        - `FunctionType.BM25`: Uses the BM25 algorithm for generating sparse embeddings from a `VARCHAR` field.

    - **input_field_names** (*string[]*)

        The name of the field containing the raw data that requires conversion to vector representation. For functions using `FunctionType.BM25`, this parameter accepts only one field name.

    - **output_field_names** (*string[]*)

        The name of the field where the generated embeddings will be stored. This should correspond to a vector field defined in the collection schema. For functions using `FunctionType.BM25`, this parameter accepts only one field name.

- **num_partitions** (*number)*

    The number of partitions to create in the collection.

    <Admonition type="info" icon="📘" title="Notes">
    
    Data partitioning is a technique used to organize data based on certain criteria. With data partitioning, you can create, load, release, and drop partitions separately, as well as conduct searches and queries within them.

    </Admonition>

- **partition_key_field** (*string*)

    The name of the field that serves as the partition key.

    <Admonition type="info" icon="📘" title="Notes">
    
    Partition key are used to store entities into different partitions based on their key values. In other words, a partition key groups entities with the same key together and irrelevant partitions can avoid being scanned when you filter by the key field. Partition keys can greatly speed up query performance compared to traditional filtering methods.

    </Admonition>

- **clustering_key_field** (*string*)

    The name of the field that serves as the clustering key.

    <Admonition type="info" icon="📘" title="Notes">
    
    Clustering Compaction is a feature in Milvus that redistributes entities among segments in a collection based on the values in a scalar field. To enable this feature, you first need to select a scalar field as the clustering key. This allows Milvus to redistribute entities into a segment when their clustering key values fall within a specific range. When you trigger a clustering compaction, Milvus generates/updates a global index called PartitionStats, which records the mapping relationship between segments and clustering key values.

    </Admonition>

- **shards_num** (*number)*

    The number of shards to create along with the creation of this collection. 

    The value defaults to **1**, indicating that one shard is to be created along with this collection.

    <Admonition type="info" icon="📘" title="Notes">
    
    Sharding refers to distributing write operations to different nodes to make the most of the parallel computing potential of a Milvus cluster for writing data.
    
    By default, a collection contains one shard.

    </Admonition>

- **properties** (Record&lt;string, string | number | boolean&gt;) 

    The extra properties of the collection in key-value pairs. Possible values are:

    - **collection.ttl.seconds** (*number*)

        The time-to-live duration for the current collection in seconds.

    - **mmap.enabled** (*boolean*)

        Whether to enable mmap collection-wide.

    - **partitionkey.isolation** (*boolean*)

        Whether to enable partition key isolation.

    - **dynamicfield.enabled** (*boolean*)

        Whether to enable the dynamic field.

    - **allow_insert_auto_id** (*boolean*)

        Whether to allow primary key insertion when autoID is enabled.

- **index_params** (*CreateIndexSimpleReq[]* | *CreateIndexSimpleReq*)

    The index parameters.

    - **field_name** (*string*)

        The name of the field to index.

    - **index_name** (*string*)

        The name of the index file to generate.

    - **index_type** (*string*)

        The type of index algorithm to use.

    - **metric_type** (*string*)

        The metric type used to measure similarity between vector embeddings.

    - **params** (*KeyValueObj*)

        Extra index-related parameters in key-value pairs.

- **timeout** (*number*)

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response returns or error occurs.

- **external_source** (*string*)

    The external source path. This applies to the creation of external collections.

    On Zilliz Cloud, `external_source` accepts two schemes: `volume://<volume_name>/<path>` and `milvus://<instance_id>/<db_name>/<collection_name>`. The `milvus://` scheme points to a collection on another cluster compatible with Milvus v3.0.x in the same project and region; the scheme must be lowercase, all three segments are required, and a single trailing slash is tolerated. It is required when creating an external collection.

- **external_spec** (*string*)

    The external spec configuration. This applies to the creation of external collections.

    The spec is a JSON string of secondary parameters such as `format`. Possible `format` values are `parquet`, `vortex`, `lance-table`, `iceberg-table`, and `milvus-table`. For `milvus-table`, set `external_source` to a Milvus snapshot metadata JSON path, for example `s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`.

    On Zilliz Cloud, `external_spec` is optional when creating an external collection: for a `milvus://` source, omitting it defaults `format` to `milvus-table`; for other sources, provide the spec with the matching `format` (`parquet`, `vortex`, `lance-table`, `iceberg-table`).

- **file_resource_ids** (*Array&lt;number | string&gt;*)

    The external file resource IDs. This applies to the creation of external collections.

</NextChannel>

**RETURNS:**

*Promise\<ResStatus\>*

This method returns a promise that resolves to a **ResStatus** object.

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **code** (*number*) -

    A code that indicates the operation result. It remains **0** if this operation succeeds.

- **error_code** (*string* | *number*) -

    An error code that indicates an occurred error. It remains **Success** if this operation succeeds. 

- **reason** (*string*) - 

    The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    A code that indicates the operation result. It remains **0** if this operation succeeds.

- **error_code** (*string* | *number*)

    An error code that indicates an occurred error. It remains **Success** if this operation succeeds. 

- **reason** (*string*)

    The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

</NextChannel>

**EXCEPTIONS:**

- **Error**

    This exception is raised when any error occurs during this operation.

## Example\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
 const resStatus = await milvusClient.createCollection({
   collection_name: 'my_collection',
   fields: [
     {
       name: "vector_01",
       description: "vector field",
       data_type: DataType.FloatVector,
       type_params: {
         dim: "8"
       }
     },
     {
       name: "age",
       data_type: DataType.Int64,
       autoID: true,
       is_primary_key: true,
       description: "",
     },
   ],
 });
```
