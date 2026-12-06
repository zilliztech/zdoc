---
title: "getRestoreSnapshotState() | Node.js"
slug: /node/node/Snapshot-getRestoreSnapshotState
sidebar_label: "getRestoreSnapshotState()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation checks the state of a snapshot restore job. Use the jobid returned by restoreSnapshot(). | Node.js"
type: docx
token: IHY0di5uzooBe8xOCJqci9vinNh
sidebar_position: 4
keywords: 
  - Context Window
  - Natural language search
  - Similarity Search
  - multimodal RAG
  - zilliz
  - zilliz cloud
  - cloud
  - getRestoreSnapshotState()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getRestoreSnapshotState()

This operation checks the state of a snapshot restore job. Use the job_id returned by restoreSnapshot().

```javascript
await milvusClient.getRestoreSnapshotState(data: GetRestoreSnapshotStateReq)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.getRestoreSnapshotState({
    job_id: number | string,
    timeout?: number,
    client_request_id?: string,
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **job_id** (*number | string*) -
**[REQUIRED]**
The restore job ID returned by restoreSnapshot().

- **timeout** (*number*) -
An optional duration of time in milliseconds to allow for the RPC. If it is set to undefined, the client keeps waiting until the server responds or an error occurs. Default is undefined.

- **client_request_id** (*string*) -
A trace ID for request tracking. Optional.

</NextChannel>

<NextChannel action="include">

- **job_id** (*number | string*)
**[REQUIRED]**
The restore job ID returned by restoreSnapshot().

- **timeout** (*number*)
An optional duration of time in milliseconds to allow for the RPC. If it is set to undefined, the client keeps waiting until the server responds or an error occurs. Default is undefined.

- **client_request_id** (*string*)
An optional, caller-supplied ID for request tracking and log or trace correlation. The SDK sends it as the `client-request-id` gRPC metadata header and never generates one. Use a unique value per request, such as a UUID. A value in OpenTelemetry trace-ID form (32 lowercase hexadecimal characters) is also used by client telemetry as a trace ID.

</NextChannel>

**RETURNS:**

*Promise&lt;GetRestoreSnapshotStateResponse&gt;*

This method returns a promise that resolves to a **GetRestoreSnapshotStateResponse** object.

```javascript
{
    info: RestoreSnapshotJobInfo,
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **info** (*[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo)*) -

</NextChannel>

<NextChannel action="include">

- **info** (*[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo)*)

</NextChannel>

The current state of the restore job.

<NextChannel action="exclude">

    - **job_id** (*string*) -

        The job identifier.

    - **snapshot_name** (*string*) -

        The snapshot being restored.

    - **db_name** (*string*) -

        The target database.

    - **collection_name** (*string*) -

        The target collection name.

    - **state** (*RestoreSnapshotState*) -

        The current job state. Possible values are **RestoreSnapshotNone**, **RestoreSnapshotPending**, **RestoreSnapshotExecuting**, **RestoreSnapshotCompleted**, and **RestoreSnapshotFailed**.

    - **progress** (*number*) -

        The completion percentage as an integer between **0** and **100**.

    - **reason** (*string*) -

        The failure reason when **state** is **RestoreSnapshotFailed**, otherwise an empty string.

    - **start_time** (*string*) -

        The time at which the job started.

    - **time_cost** (*string*) -

        The total elapsed time since the job started.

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

    - **job_id** (*string*)

        The job identifier.

    - **snapshot_name** (*string*)

        The snapshot being restored.

    - **db_name** (*string*)

        The target database.

    - **collection_name** (*string*)

        The target collection name.

    - **state** (*RestoreSnapshotState*)

        The current job state. Possible values are **RestoreSnapshotNone**, **RestoreSnapshotPending**, **RestoreSnapshotExecuting**, **RestoreSnapshotCompleted**, and **RestoreSnapshotFailed**.

    - **progress** (*number*)

        The completion percentage as an integer between **0** and **100**.

    - **reason** (*string*)

        The failure reason when **state** is **RestoreSnapshotFailed**, otherwise an empty string.

    - **start_time** (*string*)

        The time at which the job started.

    - **time_cost** (*string*)

        The total elapsed time since the job started.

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

const res = await client.getRestoreSnapshotState({
    job_id: 'job_12345',
});
```
