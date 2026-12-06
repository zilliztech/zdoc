---
title: "alterDatabaseProperties() | Node.js"
slug: /node/node/Database-alterDatabaseProperties
sidebar_label: "alterDatabaseProperties()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation modifies the properties of the specified database. | Node.js"
type: docx
token: NNWed9Vd1o7vDkxY4pncM4wYnaf
sidebar_position: 7
keywords: 
  - nearest neighbor search
  - Agentic RAG
  - rag llm architecture
  - private llms
  - zilliz
  - zilliz cloud
  - cloud
  - alterDatabaseProperties()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# alterDatabaseProperties()

This operation modifies the properties of the specified database.

```javascript
await milvusClient.alterDatabaseProperties(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.alterDatabaseProperties({
    db_name: string,
    db_id?: string,
    delete_keys?: string[],
    properties: Record<string, string | number | boolean>
    timeout?: number
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database whose properties are to be modified.

    There should be a database with the specified name. Otherwise, exceptions will occur.

- **db_id** (*string*) -

    The ID of the database whose properties are to be modified. Optional.

- **delete_keys** (*string[]*) -

    Names of the properties to drop in an array. Possible database properties are as follows:

    - **database.replica.number** (*number*) -

        Number of replicas for the database.

    - **database.resource_groups** (*string[]*) -

        Resource groups dedicated to the database.

    - **database.diskQuota.mb** (*number*) -

        Disk quota allocated to the database in megabytes (**MB**).

    - **database.max.collections** (*number*) -

        Maximum number of collections allowed in the database.

    - **database.force.deny.writing** (*boolean*) -

        Whether to deny all write operations in the database.

    - **database.force.deny.reading** (*boolean*) -

        Whether to deny all read operations in the database.

- **properties** (*Record&lt;string, string | number | boolean&gt;*) -

    Properties and their values in key-value pairs.

    - **database.replica.number** (*number*) -

        Number of replicas for the database.

    - **database.resource_groups** (*string[]*) -

        Resource groups dedicated to the database.

    - **database.diskQuota.mb** (*number*) -

        Disk quota allocated to the database in megabytes (**MB**).

    - **database.max.collections** (*number*) -

        Maximum number of collections allowed in the database.

    - **database.force.deny.writing** (*boolean*) -

        Whether to deny all write operations in the database.

    - **database.force.deny.reading** (*boolean*) -

        Whether to deny all read operations in the database.

- **timeout** (*number*) -

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the database whose properties are to be modified.

    There should be a database with the specified name. Otherwise, exceptions will occur.

- **db_id** (*string*)

    The ID of the database whose properties are to be modified. Optional.

- **delete_keys** (*string[]*)

    Names of the properties to drop in an array. Possible database properties are as follows:

    - **database.replica.number** (*number*)

        Number of replicas for the database.

    - **database.resource_groups** (*string[]*)

        Resource groups dedicated to the database.

    - **database.diskQuota.mb** (*number*)

        Disk quota allocated to the database in megabytes (**MB**).

    - **database.max.collections** (*number*)

        Maximum number of collections allowed in the database.

    - **database.force.deny.writing** (*boolean*)

        Whether to deny all write operations in the database.

    - **database.force.deny.reading** (*boolean*)

        Whether to deny all read operations in the database.

- **properties** (*Record&lt;string, string | number | boolean&gt;*)

    Properties and their values in key-value pairs.

    - **database.replica.number** (*number*)

        Number of replicas for the database.

    - **database.resource_groups** (*string[]*)

        Resource groups dedicated to the database.

    - **database.diskQuota.mb** (*number*)

        Disk quota allocated to the database in megabytes (**MB**).

    - **database.max.collections** (*number*)

        Maximum number of collections allowed in the database.

    - **database.force.deny.writing** (*boolean*)

        Whether to deny all write operations in the database.

    - **database.force.deny.reading** (*boolean*)

        Whether to deny all read operations in the database.

- **timeout** (*number*)

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise\<ResStatus\>*

This method returns a promise that resolves to a **ResStatus** object.

```javascript
{
    code: number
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
const resStatus = await milvusClient.alterDatabaseProperties({ 
    db_name: 'new_db',
    delete_keys: ['database.replica.number'] 
});
```
