---
title: "describeUser() | Node.js"
slug: /node/node/Authentication-describeUser
sidebar_label: "describeUser()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This is a method template. | Node.js"
type: docx
token: Da9KdvvWroKX9cxOwsmcLRBxnVb
sidebar_position: 10
keywords: 
  - Elastic vector database
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - Annoy vector search
  - zilliz
  - zilliz cloud
  - cloud
  - describeUser()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# describeUser()

This operation describes a user and its assigned roles.

```javascript
await milvusClient.describeUser(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.describeUser({
    includeRoleInfo?: boolean,
    timeout?: number,
    username: string
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **username** (*string*) -

    **[REQUIRED]**

    The name of the user to describe.

- **includeRoleInfo** (*boolean*) -

    A boolean value indicating whether to include role information.

- **timeout** (*number*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **username** (*string*)

    **[REQUIRED]**

    The name of the user to describe.

- **includeRoleInfo** (*boolean*)

    A boolean value indicating whether to include role information.

- **timeout** (*number*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise&lt;SelectUserResponse&gt;*

This method returns a promise that resolves to a **SelectUserResponse** object.

```javascript
{
    results: UserResult[],
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **results** (*UserResult[]*) -
A list of **UserResult** objects. For `describeUser()`, this list contains a single entry describing the requested user.

    - **user** (*[User](./Authentication-User)*) -

        A **[User](./Authentication-User)** object identifying the user.

    - **roles** (*[RoleEntity](./Authentication-RoleEntity)[]*) -

        A list of roles assigned to this user.

    - **description** (*string*) -

        The description of the user.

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

- **results** (*UserResult[]*)
A list of **UserResult** objects. For `describeUser()`, this list contains a single entry describing the requested user.

    - **user** (*[User](./Authentication-User)*)

        A **[User](./Authentication-User)** object identifying the user.

    - **roles** (*[RoleEntity](./Authentication-RoleEntity)[]*)

        A list of roles assigned to this user.

    - **description** (*string*)

        The description of the user.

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
milvusClient.describeUser({username: 'name'})
```
