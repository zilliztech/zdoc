---
title: "allocTimestamp() | Node.js"
slug: /node/node/Client-allocTimestamp
sidebar_label: "allocTimestamp()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Allocates a Milvus hybrid logical timestamp from the proxy and returns it as a decimal string. | Node.js"
type: origin
token: shared-Client-allocTimestamp
sidebar_position: 1
keywords: 
  - allocTimestamp
  - hybrid logical timestamp
  - timestamp
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# allocTimestamp()

This operation allocates a Milvus hybrid logical timestamp from the proxy.

```javascript
await milvusClient.allocTimestamp(data?: GrpcTimeOut)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.allocTimestamp({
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

*Promise&lt;AllocTimestampResponse&gt;*

This method returns a promise that resolves to an **AllocTimestampResponse** object.

```javascript
{
    status:  ResStatus,
    timestamp: string
}
```

**PARAMETERS:**

- **timestamp** (*string*)

    The Milvus hybrid logical timestamp, returned as a decimal string by default.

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

const res = await client.allocTimestamp();
console.log(res.timestamp);
```
