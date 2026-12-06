---
title: "deleteEntities() | Node.js"
slug: /node/node/Vector-deleteEntities
sidebar_label: "deleteEntities()"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation deletes entities from a collection using a boolean expression or a filter. | Node.js"
type: origin
token: shared-Vector-deleteEntities
keywords: 
  - delete entities
  - delete
  - boolean expression
  - zilliz
  - zilliz cloud
  - cloud
  - deleteEntities()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# deleteEntities()

This operation deletes entities from a collection using a boolean expression or a filter.

```javascript
await milvusClient.deleteEntities(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.deleteEntities({
   db_name: string,
   collection_name: string,
   partition_name?: string,
   expr?: string,
   filter?: string,
   exprValues?: keyValueObj,
   consistency_level: ConsistencyLevelEnum,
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

- **partition_name** (*string*) -

    The name of an existing partition in the collection.

- **expr** (*string*) -

    A boolean expression used to filter entities for deletion. Provide either `expr` or `filter`, not both.

- **filter** (*string*) -

    A filter expression. This is an alias of `expr` and takes precedence over it.

- **exprValues** (*keyValueObj*) -

    Template values for the filter expression, for example `{ key: 'value' }`.

- **consistency_level** (*ConsistencyLevelEnum*) -

    The consistency level of the target collection. The value defaults to **Bounded** (**2**) with options of **Strong** (**0**), **Session** (**1**), **Bounded** (**2**), and **Eventually** (**3**). See [ConsistencyLevelEnum](./Collections-ConsistencyLevelEnum).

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

- **partition_name** (*string*)

    The name of an existing partition in the collection.

- **expr** (*string*)

    A boolean expression used to filter entities for deletion. Provide either `expr` or `filter`, not both.

- **filter** (*string*)

    A filter expression. This is an alias of `expr` and takes precedence over it.

- **exprValues** (*keyValueObj*)

    Template values for the filter expression, for example `{ key: 'value' }`.

- **consistency_level** (*ConsistencyLevelEnum*)

    The consistency level of the target collection. The value defaults to **Bounded** (**2**) with options of **Strong** (**0**), **Session** (**1**), **Bounded** (**2**), and **Eventually** (**3**). See [ConsistencyLevelEnum](./Collections-ConsistencyLevelEnum).

- **timeout** (*number*)

    The timeout duration for this operation.

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise&lt;MutationResult&gt;*

This method returns a promise that resolves to a **MutationResult** object.

```javascript
{
    succ_index: number[],
    err_index: number[],
    acknowledged: boolean,
    insert_cnt: string,
    delete_cnt: string,
    upsert_cnt: string,
    timestamp: string,
    IDs: { int_id?: { data: number[] }, str_id?: { data: string[] } },
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **succ_index** (*number[]*) -
The zero-based positions of input entities that matched the expression and were marked deleted.

- **err_index** (*number[]*) -
The zero-based positions of input entities that did not match any row.

- **acknowledged** (*boolean*) -
Whether the delete was acknowledged by Milvus.

- **insert_cnt** (*string*) -
Always **"0"** for `deleteEntities()`.

- **delete_cnt** (*string*) -
The number of rows logically deleted by this operation.

- **upsert_cnt** (*string*) -
Always **"0"** for `deleteEntities()`.

- **timestamp** (*string*) -
The hybrid timestamp at which the delete became visible.

- **IDs** (*[StringArrayId](./Vector-StringArrayId)* | *[NumberArrayId](./Vector-NumberArrayId)*) -

</NextChannel>

<NextChannel action="include">

- **succ_index** (*number[]*)
The zero-based positions of input entities that matched the expression and were marked deleted.

- **err_index** (*number[]*)
The zero-based positions of input entities that did not match any row.

- **acknowledged** (*boolean*)
Whether the delete was acknowledged by Milvus.

- **insert_cnt** (*string*)
Always **"0"** for `deleteEntities()`.

- **delete_cnt** (*string*)
The number of rows logically deleted by this operation.

- **upsert_cnt** (*string*)
Always **"0"** for `deleteEntities()`.

- **timestamp** (*string*)
The hybrid timestamp at which the delete became visible.

- **IDs** (*[StringArrayId](./Vector-StringArrayId)* | *[NumberArrayId](./Vector-NumberArrayId)*)

</NextChannel>

The primary keys that were targeted by this delete. For the full field reference, refer to the `insert()` doc.

<NextChannel action="exclude">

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
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const resStatus = await milvusClient.deleteEntities({
    collection_name: 'my_collection',
    expr: 'id in [1, 2, 3]',
});
```
