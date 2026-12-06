---
title: "alterCollectionFunction() | Node.js"
slug: /node/node/Collections-alterCollectionFunction
sidebar_label: "alterCollectionFunction()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation modifies a custom function in an existing collection. | Node.js"
type: docx
token: DBEFdVorMomen0x4xNEcKkM1n8O
sidebar_position: 22
keywords: 
  - knn
  - Image Search
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - cloud
  - alterCollectionFunction()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# alterCollectionFunction()

This operation modifies a custom function in an existing collection.

```javascript
await milvusClient.alterCollectionFunction(data: AlterCollectionFunctionReq)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.alterCollectionFunction({
    collection_name: string,
    function_name: string,
    function: FunctionObject,
    db_name?: string,
    timeout?: number,
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of the collection containing the function to modify.

- **function_name** (*string*) -

    **[REQUIRED]**

    The name of the function to alter.

- **function** (*[FunctionObject](./Collections-FunctionObject)*) -

    **[REQUIRED]**

    The updated function schema. See [FunctionObject](./Collections-FunctionObject).

- **db_name** (*string*) -

    The name of the database where the collection resides.

- **timeout** (*number*) -

    The timeout duration in milliseconds for this operation.

</NextChannel>

<NextChannel action="include">

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the collection containing the function to modify.

- **function_name** (*string*)

    **[REQUIRED]**

    The name of the function to alter.

- **function** (*[FunctionObject](./Collections-FunctionObject)*)

    **[REQUIRED]**

    The updated function schema. See [FunctionObject](./Collections-FunctionObject).

- **db_name** (*string*)

    The name of the database where the collection resides.

- **timeout** (*number*)

    The timeout duration in milliseconds for this operation.

</NextChannel>

**RETURNS:**

*Promise&lt;ResStatus&gt;*

This method returns a promise that resolves to a **ResStatus** object.

**EXCEPTIONS:**

- **Error**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```javascript
import { MilvusClient, FunctionType } from '@zilliz/milvus2-sdk-node';

const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const resStatus = await milvusClient.alterCollectionFunction({
    collection_name: 'my_collection',
    function_name: 'my_bm25_function',
    function: {
        name: 'my_bm25_function',
        description: 'Updated BM25 sparse embedding function',
        type: FunctionType.BM25,
        input_field_names: ['text'],
        output_field_names: ['sparse_vector'],
        params: {},
    },
});
```
