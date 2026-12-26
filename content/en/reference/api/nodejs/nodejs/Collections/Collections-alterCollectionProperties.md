---
title: "alterCollectionProperties() | Node.js"
slug: /node/node/Collections-alterCollectionProperties
sidebar_label: "alterCollectionProperties()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation modifies the properties of a specified collection. | Node.js"
type: docx
token: EHPGdbCP5o7UzCxlDnRc6y5Pn1c
sidebar_position: 3
keywords: 
  - Zilliz Cloud
  - what is milvus
  - milvus database
  - milvus lite
  - zilliz
  - zilliz cloud
  - cloud
  - alterCollectionProperties()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# alterCollectionProperties()

This operation modifies the properties of a specified collection.

```javascript
await milvusClient.alterCollectionProperties(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.alterCollectionProperties({
   db_name?: string
   collection_name: string,
   delete_keys?: string[],
   properties: Properties,
   timeout?: number
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*)

    The name of the database that holds the target collection.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the target collection to reassign an alias to.

- **delete_keys** (*string[]*)

    The properties to delete.

- **properties** (*Properties*)

    **[REQUIRED]**

    The properties to change and their expected values in a TypeScript **Record**. Possible values are as follows:

    - **collection.ttl.seconds** (*number*)

        The time-to-live (TTL) of a collection in seconds.

    - **mmap.enabled** (*boolean*)

        Whether to enable mmap for the raw data and indexes of all fields in the collection.

- **timeout** (*number*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database that holds the target collection.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the target collection to reassign an alias to.

- **delete_keys** (*string[]*)

    The properties to delete.

- **properties** (*Properties*)

    **[REQUIRED]**

    The properties to change and their expected values in a TypeScript **Record**. Possible values are as follows:

    - **collection.ttl.seconds** (*number*)

        The time-to-live (TTL) of a collection in seconds.

    - **mmap.enabled** (*boolean*)

        Whether to enable mmap for the raw data and indexes of all fields in the collection.

    - **collection.replica.number** (*number*)

        The number of replicas of the collection. Milvus uses this value as the default replica count when you load the collection, and altering it on a loaded collection resizes the replicas in place, without releasing and reloading the collection.

    - **collection.resource_groups** (*string*)

        The resource groups that host the replicas of the collection, formatted as a comma-separated string without spaces (for example, **rg1,rg2**). Milvus loads the replicas into these resource groups, and altering this property on a loaded collection redistributes the replicas across the specified resource groups in place. For details, refer to [Manage Resource Groups](https://milvus.io/docs/resource_group.md).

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

- **code** (*number*)

    A code that indicates the operation result. It remains **0** if this operation succeeds.

- **error_code** (*string* | *number*)

    An error code that indicates an occurred error. It remains **Success** if this operation succeeds. 

- **reason** (*string*)

    The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

**EXCEPTIONS:**

- **Error**

    This exception is raised when any error occurs during this operation.

## Example\{#example}

<NextChannel action="exclude">

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.ttl.seconds": 18000}
});
```

</NextChannel>

<NextChannel action="include">

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.ttl.seconds": 18000}
});

// Scale a loaded collection to two replicas across rg1 and rg2
// without releasing and reloading it
const scaleStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.replica.number": 2, "collection.resource_groups": "rg1,rg2"}
});
```

</NextChannel>
