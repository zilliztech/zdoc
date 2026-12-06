---
title: "createDatabase() | Node.js"
slug: /node/node/Database-createDatabase
sidebar_label: "createDatabase()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "This operation creates a database. | Node.js"
type: docx
token: UouKd4h01oL9Rqx73jjcHM3enSh
sidebar_position: 2
keywords: 
  - milvus database
  - milvus lite
  - milvus benchmark
  - managed milvus
  - zilliz
  - zilliz cloud
  - cloud
  - createDatabase()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# createDatabase()

This operation creates a database.

```javascript
await milvusClient.createDatabase(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.createDatabase({
    db_name: string,
    properties?: Object
    timeout?: number
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the database to create.

    There should be no database that has the specified name. Otherwise, exceptions will occur.

- **properties** (*Object*) -

    Properties to set along with database creation. Possible database properties are as follows:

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

    The name of the database to create.

    There should be no database that has the specified name. Otherwise, exceptions will occur.

- **properties** (*Object*)

    Properties to set along with database creation. Possible database properties are as follows:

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
const resStatus = await milvusClient.createDatabase({
    db_name: 'new_db',
    properties: { 'database.resource_groups': 'rg1' },
});
```
