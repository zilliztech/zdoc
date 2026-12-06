---
title: "dropAllRoles() | Node.js"
slug: /node/node/Authentication-dropAllRoles
sidebar_label: "dropAllRoles()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation drops all roles in Milvus. | Node.js"
type: docx
token: E5rYdw3EWo2WKZxEyGac049an3e
sidebar_position: 11
keywords: 
  - Context Window
  - Natural language search
  - Similarity Search
  - multimodal RAG
  - zilliz
  - zilliz cloud
  - cloud
  - dropAllRoles()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# dropAllRoles()

This operation drops all roles in Milvus.

```javascript
await milvusClient.dropAllRoles(data?)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.dropAllRoles({
   timeout?: number
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **timeout** (*number*) -  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **timeout** (*number*)

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise\<ResStatus[]\>*

This method returns a list of promises, each of which resolves to a **ResStatus** object.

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
milvusClient.dropAllRoles()
```
