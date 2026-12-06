---
title: "createRole() | Node.js"
slug: /node/node/Authentication-createRole
sidebar_label: "createRole()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation creates a custom role. | Node.js"
type: docx
token: SDoYdccLWo1W3PxkNFncibwDnch
sidebar_position: 6
keywords: 
  - what is milvus
  - milvus database
  - milvus lite
  - milvus benchmark
  - zilliz
  - zilliz cloud
  - cloud
  - createRole()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# createRole()

This operation creates a custom role.

```javascript
await milvusClient.createRole(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.createRole({
   roleName: string,
   description?: string,
   timeout?: number
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **roleName** (*string*) -

    **[REQUIRED]**

    The name of the role to create.

- **description** (*string*) -

    The description of the role to create.

- **timeout** (*number*) -

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **roleName** (*string*)

    **[REQUIRED]**

    The name of the role to create.

- **description** (*string*)

    The description of the role to create.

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
await milvusClient.createRole({
   roleName: 'exampleRole',
 })
```
