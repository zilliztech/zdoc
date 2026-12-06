---
title: "listGrants() | Node.js"
slug: /node/node/Authentication-listGrants
sidebar_label: "listGrants()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation lists the privileges granted to the specified role. | Node.js"
type: docx
token: CJ9DdmU1ooquOnxcK5AciA3sn3g
sidebar_position: 18
keywords: 
  - Managed vector database
  - Pinecone vector database
  - Audio search
  - what is semantic search
  - zilliz
  - zilliz cloud
  - cloud
  - listGrants()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# listGrants()

This operation lists the privileges granted to the specified role.

```javascript
await milvusClient.listGrants(data)
```

## Request Syntax\{#request-syntax}

```javascript
 milvusClient.listGrants({
   roleName: 'roleName',
   db_name?: string,
   timeout?: number,
 });
```

**PARAMETERS:**

<NextChannel action="exclude">

- **roleName** (*string*)  

    The target role name

    Setting this to the name of a non-existing role may result in errors.

- **db_name** (*string*)  

    The name of the database to which the target role belongs.

- **timeout** (*number*) -

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **roleName** (*string*)  

    The target role name

    Setting this to the name of a non-existing role may result in errors.

- **db_name** (*string*)  

    The name of the database to which the target role belongs.

- **timeout** (*number*)

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise&lt;SelectGrantResponse&gt;*

This method returns a promise that resolves to a **SelectGrantResponse** object.

```javascript
{
    entities: GrantEntity[],
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **entities** (*[GrantEntity](./Authentication-GrantEntity)[]*) -

</NextChannel>

<NextChannel action="include">

- **entities** (*[GrantEntity](./Authentication-GrantEntity)[]*)

</NextChannel>

A list of grants attached to the requested role. Each entry pairs a privilege with the target object and the principal that granted it. For the full **GrantEntity** field reference, refer to the `describeRole()` doc.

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
 milvusClient.listGrants({
   roleName: 'roleName',
 });
```
