---
title: "renameCollection() | Node.js"
slug: /node/node/Collections-renameCollection
sidebar_label: "renameCollection()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation renames an existing collection. | Node.js"
type: docx
token: LSwVdMg4SorzZ5xSHHVcQeVDnfh
sidebar_position: 16
keywords: 
  - Zilliz database
  - Unstructured Data
  - vector database
  - IVF
  - zilliz
  - zilliz cloud
  - cloud
  - renameCollection()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# renameCollection()

This operation renames an existing collection.

```javascript
await milvusClient.renameCollection(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.renameCollection({
   db_name: string,
   collection_name: string,
   new_collection_name: string,
   new_db_name?: string,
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

- **new_collection_name** (*string*) -

    **[REQUIRED]**

    The name of the target collection after this operation.

- **new_db_name** (*string*) -

    The name of the database to move the collection to. Optional.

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

- **new_collection_name** (*string*)

    **[REQUIRED]**

    The name of the target collection after this operation.

- **new_db_name** (*string*)

    The name of the database to move the collection to. Optional.

- **timeout** (*number*)

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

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
 const resStatus = await milvusClient.renameCollection({
   collection_name: 'my_collection',
   new_collection_name: 'my_new_collection'
 });
```
