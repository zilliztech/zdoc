---
title: "getLoadState() | Node.js"
slug: /node/node/Management-getLoadState
sidebar_label: "getLoadState()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation displays whether a specified collection or partition is loaded or not. | Node.js"
type: docx
token: J17ZdPNwqo4nt3x5b8pc0H5Nnph
sidebar_position: 14
keywords: 
  - what is semantic search
  - Embedding model
  - image similarity search
  - Context Window
  - zilliz
  - zilliz cloud
  - cloud
  - getLoadState()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getLoadState()

This operation displays whether a specified collection or partition is loaded or not.

```javascript
await milvusClient.getLoadState(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.getLoadState({
   db_name: string,
   collection_name: string,
   partition_names?: string[],
   timeout?: number
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database that holds the target collection.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of a collection.

- **partition_names** (*string[]*) -

    The names of one or more partitions.

- **timeout** (*number*) -

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response returns or error occurs.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database that holds the target collection.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of a collection.

- **partition_names** (*string[]*)

    The names of one or more partitions.

- **timeout** (*number*)

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response returns or error occurs.

</NextChannel>

**RETURNS:**

*Promise&lt;GetLoadStateResponse&gt;*

This method returns a promise that resolves to a **GetLoadStateResponse** object.

```javascript
{
    state: LoadState,
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **state** (*LoadState*) -
The current load state. Possible values are **LoadStateNotExist**, **LoadStateNotLoad**, **LoadStateLoading**, and **LoadStateLoaded**.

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

- **state** (*LoadState*)
The current load state. Possible values are **LoadStateNotExist**, **LoadStateNotLoad**, **LoadStateLoading**, and **LoadStateLoaded**.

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
 const resStatus = await milvusClient.getLoadState({
   collection_name: 'my_collection',
 });
```
