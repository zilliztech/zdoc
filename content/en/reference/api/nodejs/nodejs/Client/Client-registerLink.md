---
title: "registerLink() | Node.js"
slug: /node/node/Client-registerLink
sidebar_label: "registerLink()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Calls the legacy proxy link registration RPC and returns the proxy address when provided. | Node.js"
type: origin
token: shared-Client-registerLink
sidebar_position: 11
keywords: 
  - registerLink
  - legacy proxy link registration
  - client_request_id
  - RegisterLinkResponse
  - ResStatus
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# registerLink()

This operation calls the legacy proxy link registration RPC.

```javascript
await milvusClient.registerLink(data?: GrpcTimeOut)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.registerLink({
    timeout?: number,
    client_request_id?: string,
})
```

**PARAMETERS:**

- **timeout** (*number*)

    An optional duration of time in milliseconds to allow for the RPC. If it is set to `undefined`, the client keeps waiting until the server responds or an error occurs. Default is `undefined`.

- **client_request_id** (*string*)

    An optional, caller-supplied ID for request tracking and log or trace correlation. The SDK sends it as the `client-request-id` gRPC metadata header and never generates one. Use a unique value per request, such as a UUID. A value in OpenTelemetry trace-ID form (32 lowercase hexadecimal characters) is also used by client telemetry as a trace ID.

**RETURNS:**

*Promise&lt;RegisterLinkResponse&gt;*

This method returns a promise that resolves to a **RegisterLinkResponse** object.

```javascript
{
    status:  ResStatus,
    address: { ip: string, port: string } | null
}
```

**PARAMETERS:**

- **address** (*\{ ip: string, port: string }* | *null*)

    The address returned by the proxy link registration, when one is provided.

- **ResStatus**

    A **ResStatus** object.

    - **code** (*number*)

        A code that indicates the operation result. It remains **0** if this operation succeeds.

    - **error_code** (*string* | *number*)

        An error code that indicates an occurred error. It remains **Success** if this operation succeeds.

    - **reason** (*string*)

        The reason that indicates the reason for the reported error. It remains an empty string if this operation succeeds.

**EXCEPTIONS:**

- **Error**

    This exception is raised when any error occurs during this operation.

## Example\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.registerLink();
console.log(res.address);
```
