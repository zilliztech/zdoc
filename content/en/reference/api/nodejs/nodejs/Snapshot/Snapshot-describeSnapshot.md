---
title: "describeSnapshot() | Node.js"
slug: /node/node/Snapshot-describeSnapshot
sidebar_label: "describeSnapshot()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation retrieves detailed information about a specific snapshot. | Node.js"
type: docx
token: KNOwdbcYXoVwGEx8ysScLO1CnUd
sidebar_position: 2
keywords: 
  - vector search algorithms
  - Question answering system
  - llm-as-a-judge
  - hybrid vector search
  - zilliz
  - zilliz cloud
  - cloud
  - describeSnapshot()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# describeSnapshot()

This operation retrieves detailed information about a specific snapshot.

```javascript
await milvusClient.describeSnapshot(data: DescribeSnapshotReq)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.describeSnapshot({
    collection_name: string,
    snapshot_name: string,
    db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **collection_name** (*string*) -
**[REQUIRED]**
The name of the collection the snapshot belongs to.

- **snapshot_name** (*string*) -
**[REQUIRED]**
The name of the snapshot to describe.

- **db_name** (*string*) -
The name of the database. Optional.

- **timeout** (*number*) -
An optional duration of time in milliseconds to allow for the RPC. If it is set to undefined, the client keeps waiting until the server responds or an error occurs. Default is undefined.

- **client_request_id** (*string*) -
A trace ID for request tracking. Optional.

</NextChannel>

<NextChannel action="include">

- **collection_name** (*string*)
**[REQUIRED]**
The name of the collection the snapshot belongs to.

- **snapshot_name** (*string*)
**[REQUIRED]**
The name of the snapshot to describe.

- **db_name** (*string*)
The name of the database. Optional.

- **timeout** (*number*)
An optional duration of time in milliseconds to allow for the RPC. If it is set to undefined, the client keeps waiting until the server responds or an error occurs. Default is undefined.

- **client_request_id** (*string*)
An optional, caller-supplied ID for request tracking and log or trace correlation. The SDK sends it as the `client-request-id` gRPC metadata header and never generates one. Use a unique value per request, such as a UUID. A value in OpenTelemetry trace-ID form (32 lowercase hexadecimal characters) is also used by client telemetry as a trace ID.

</NextChannel>

**RETURNS:**

*Promise&lt;DescribeSnapshotResponse&gt;*

This method returns a promise that resolves to a **DescribeSnapshotResponse** object.

```javascript
{
    name: string,
    description: string,
    collection_name: string,
    partition_names: string[],
    create_ts: string,
    s3_location: string,
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **name** (*string*) -
The snapshot name.

- **description** (*string*) -
The description supplied at snapshot creation, or an empty string if none was provided.

- **collection_name** (*string*) -
The collection that owns the snapshot.

- **partition_names** (*string[]*) -
The partition names captured by the snapshot.

- **create_ts** (*string*) -
The hybrid timestamp at which the snapshot was created.

- **s3_location** (*string*) -
The object-store URI where the snapshot data is persisted.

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

- **name** (*string*)
The snapshot name.

- **description** (*string*)
The description supplied at snapshot creation, or an empty string if none was provided.

- **collection_name** (*string*)
The collection that owns the snapshot.

- **partition_names** (*string[]*)
The partition names captured by the snapshot.

- **create_ts** (*string*)
The hybrid timestamp at which the snapshot was created.

- **s3_location** (*string*)
The object-store URI where the snapshot data is persisted.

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

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.describeSnapshot({
    collection_name: 'my_collection',
    snapshot_name: 'snapshot_2024_01',
});
```
