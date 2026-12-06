---
title: "getIndexStatistics() | Node.js"
slug: /node/node/Management-getIndexStatistics
sidebar_label: "getIndexStatistics()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation gets the index statistics of the specified index, including the number of indexed rows and the total number of rows. | Node.js"
type: origin
token: shared-Management-getIndexStatistics
displayed_sidebar: nodeSidebar

---

# getIndexStatistics()

This operation gets the index statistics of the specified index, including the number of indexed rows and the total number of rows.

```javascript
await milvusClient.getIndexStatistics(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.getIndexStatistics({
      db_name?: string,
      collection_name: string,
      field_name?: string,
      index_name?: string,
      timeout?: number
});
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database that holds the target collection.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of an existing collection.

- **field_name** (*string*) -

    The name of an existing field in the collection.

- **index_name** (*string*) -

    The name of the index whose statistics to get.

- **timeout** (*number*) -

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database that holds the target collection.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of an existing collection.

- **field_name** (*string*)

    The name of an existing field in the collection.

- **index_name** (*string*)

    The name of the index whose statistics to get.

- **timeout** (*number*)

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise&lt;DescribeIndexResponse&gt;*

This method returns a promise that resolves to a **DescribeIndexResponse** object.

```javascript
{
    index_descriptions: IndexDescription[],
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **index_descriptions** (*[IndexDescription](./Management-IndexDescription)[]*) -

</NextChannel>

<NextChannel action="include">

- **index_descriptions** (*[IndexDescription](./Management-IndexDescription)[]*)

</NextChannel>

A list of index descriptions for the requested index. Each entry includes **indexed_rows** and **total_rows**.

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

const res = await milvusClient.getIndexStatistics({
    collection_name: 'my_collection',
    index_name: 'my_index',
});
```
