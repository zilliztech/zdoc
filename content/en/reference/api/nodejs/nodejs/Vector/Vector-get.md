---
title: "get() | Node.js"
slug: /node/node/Vector-get
sidebar_label: "get()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation gets specific entities by their IDs. | Node.js"
type: docx
token: IbxXdvdZlonJk9xnlk2cZlIinCh
sidebar_position: 3
keywords: 
  - vector databases comparison
  - Faiss
  - Video search
  - AI Hallucination
  - zilliz
  - zilliz cloud
  - cloud
  - get()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# get()

This operation gets specific entities by their IDs.

```javascript
await milvusClient.get(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.get({
   db_name: string,
   collection_name: string,
   consistency_level?: ConsistencyLevelEnum,
   ids: string[] | number[],
   limit?: number,
   offset?: number,
   output_fields?: string[],
   partition_names?: string[],
   transformers?: OutputTransformers,
   exprValues?: keyValueObj,
   timeout?: number
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database that holds the target collection.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of an existing collection.

- **ids** (*string[]* | *number[]*) -

    **[REQUIRED]**

    A specific entity ID or a list of entity IDs.

- **consistency_level** (*ConsistencyLevelEnum*) -

    The consistency level of the target collection. See [ConsistencyLevelEnum](./Collections-ConsistencyLevelEnum).

- **limit** (*number*) -

    The total number of entities to return.

    You can use this parameter in combination with **offset** in **param** to enable pagination.

    The sum of this value and **offset** in **param** should be less than or equal to 16,384. 

- **offset** (*number*) -

    The number of records to skip in the search result. 

    You can use this parameter in combination with `limit` to enable pagination.

    The sum of this value and `limit` should be less than or equal to 16,384. 

- **partition_names** (*string[]*) -

    A list of the names of the partitions in the target collection.

- **output_fields** (*string[]*) -

    A list of field names to include in each entity in return.

    The value defaults to **None**. If left unspecified, all fields are selected as the output fields.

- **transformers** (*[OutputTransformers](./Vector-OutputTransformers)*) -

    A custom function to convert data for specific data types.

- **exprValues** (*keyValueObj*) -

    If you use placeholders in the filter expression, you can specify the actual values for these placeholders as key-value pairs.

- **timeout** (*number*) -

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database that holds the target collection.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of an existing collection.

- **ids** (*string[]* | *number[]*)

    **[REQUIRED]**

    A specific entity ID or a list of entity IDs.

- **consistency_level** (*ConsistencyLevelEnum*)

    The consistency level of the target collection. See [ConsistencyLevelEnum](./Collections-ConsistencyLevelEnum).

- **limit** (*number*)

    The total number of entities to return.

    You can use this parameter in combination with **offset** in **param** to enable pagination.

    The sum of this value and **offset** in **param** should be less than or equal to 16,384. 

- **offset** (*number*)

    The number of records to skip in the search result. 

    You can use this parameter in combination with `limit` to enable pagination.

    The sum of this value and `limit` should be less than or equal to 16,384. 

- **partition_names** (*string[]*)

    A list of the names of the partitions in the target collection.

- **output_fields** (*string[]*)

    A list of field names to include in each entity in return.

    The value defaults to **None**. If left unspecified, all fields are selected as the output fields.

- **transformers** (*[OutputTransformers](./Vector-OutputTransformers)*)

    A custom function to convert data for specific data types.

- **exprValues** (*keyValueObj*)

    If you use placeholders in the filter expression, you can specify the actual values for these placeholders as key-value pairs.

- **timeout** (*number*)

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise&lt;QueryResults&gt;*

This method returns a promise that resolves to a **QueryResults** object.

```javascript
{
    data: Record<string, any>[],
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **data** (*Record&lt;string, any&gt;[]*) -
The rows whose primary keys match the supplied **ids**. Each entry is keyed by field name and carries the value for every requested **output_fields** entry plus the primary key.

- **ResStatus**
A **ResStatus** object.

    - **code** (*number*) -

        A code that indicates the operation result. It remains **0** if this operation succeeds.

    - **error_code** (*string* | *number*) -

        An error code that indicates an occurred error. It remains **Success** if this operation succeeds.

    - **reason** (*string*) -

        The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

</NextChannel>

<NextChannel action="include">

- **data** (*Record&lt;string, any&gt;[]*)
The rows whose primary keys match the supplied **ids**. Each entry is keyed by field name and carries the value for every requested **output_fields** entry plus the primary key.

- **ResStatus**
A **ResStatus** object.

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
 const getResults = await milvusClient.get({
   collection_name: 'my_collection',
   ids: ['1','2','3','4','5','6','7','8'],
   output_fields: ["age"],
 });
```
