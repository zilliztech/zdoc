---
title: "checkCompatibility() | Node.js"
slug: /node/node/Client-checkCompatibility
sidebar_label: "checkCompatibility()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation checks the compatibility of the SDK with the Milvus server. | Node.js"
type: docx
token: Tq1Md4GuIoNbfuxK03ncIa7onMc
sidebar_position: 1
keywords: 
  - Anomaly Detection
  - sentence transformers
  - Recommender systems
  - information retrieval
  - zilliz
  - zilliz cloud
  - cloud
  - checkCompatibility()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# checkCompatibility()

This operation checks the compatibility of the SDK with the Milvus server.

```javascript
await milvusClient.checkCompatibility(data?)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.checkCompatibility({
    checker?: Function,
    message?: string
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **checker** (*Function*) -

    A callback function that will be called if the current SDK is compatible.

- **message** (*string*) -  

    The error message to throw if the SDK is incompatible.

</NextChannel>

<NextChannel action="include">

- **checker** (*Function*)

    A callback function that will be called if the current SDK is compatible.

- **message** (*string*)

    The error message to throw if the SDK is incompatible.

</NextChannel>

**RETURNS:**

*Promise&lt;any&gt;*

A promise that resolves to the result of the specified checker function.

**EXCEPTIONS:**

- **Error**

    This exception is raised when any error occurs during this operation.

## Example\{#example}

```javascript
await milvusClient.checkCompatibility({
   checker: () => { console.log("compatible") },
   message: "incompatible"
});
```
