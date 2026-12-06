---
title: "getRefreshExternalCollectionProgress() | Node.js"
slug: /node/node/Collections-getRefreshExternalCollectionProgress
sidebar_label: "getRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation checks the progress of a refresh job for an external collection. Use the jobid returned by refreshExternalCollection(). | Node.js"
type: docx
token: E7pZd2Yfzolgiyxcvz8cSFfKnoc
sidebar_position: 29
keywords: 
  - Anomaly Detection
  - sentence transformers
  - Recommender systems
  - information retrieval
  - zilliz
  - zilliz cloud
  - cloud
  - getRefreshExternalCollectionProgress()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getRefreshExternalCollectionProgress()

This operation checks the progress of a refresh job for an external collection. Use the job_id returned by refreshExternalCollection().

```javascript
await milvusClient.getRefreshExternalCollectionProgress(data: GetRefreshExternalCollectionProgressReq)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.getRefreshExternalCollectionProgress({
    job_id: number | string,
    timeout?: number,
    client_request_id?: string,
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **job_id** (*number | string*) -
**[REQUIRED]**
The job ID returned by refreshExternalCollection().

- **timeout** (*number*) -
An optional duration of time in milliseconds to allow for the RPC. If it is set to undefined, the client keeps waiting until the server responds or an error occurs. Default is undefined.

- **client_request_id** (*string*) -
A trace ID for request tracking. Optional.

</NextChannel>

<NextChannel action="include">

- **job_id** (*number | string*)
**[REQUIRED]**
The job ID returned by refreshExternalCollection().

- **timeout** (*number*)
An optional duration of time in milliseconds to allow for the RPC. If it is set to undefined, the client keeps waiting until the server responds or an error occurs. Default is undefined.

- **client_request_id** (*string*)
An optional, caller-supplied ID for request tracking and log or trace correlation. The SDK sends it as the `client-request-id` gRPC metadata header and never generates one. Use a unique value per request, such as a UUID. A value in OpenTelemetry trace-ID form (32 lowercase hexadecimal characters) is also used by client telemetry as a trace ID.

</NextChannel>

**RETURNS:**

*Promise&lt;GetRefreshExternalCollectionProgressResponse&gt;*

This method returns a promise that resolves to a **GetRefreshExternalCollectionProgressResponse** object.

```javascript
{
    job_info: RefreshExternalCollectionJobInfo,
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **job_info** (*[RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo)*) -

</NextChannel>

<NextChannel action="include">

- **job_info** (*[RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo)*)

</NextChannel>

The current state of the refresh job.

<NextChannel action="exclude">

    - **job_id** (*string*) -

        The job identifier.

    - **collection_name** (*string*) -

        The external collection being refreshed.

    - **state** (*RefreshExternalCollectionState*) -

        The current job state. Possible values are **RefreshPending**, **RefreshInProgress**, **RefreshCompleted**, and **RefreshFailed**.

    - **progress** (*string*) -

        The completion percentage as an integer between **"0"** and **"100"**.

    - **reason** (*string*) -

        The failure reason when **state** is **RefreshFailed**, otherwise an empty string.

    - **external_source** (*string*) -

        The external source path captured by the job.

    - **start_time** (*string*) -

        The time at which the job started.

    - **end_time** (*string*) -

        The time at which the job ended, or an empty string when the job is still running.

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

    - **collection_name** (*string*)

        The external collection being refreshed.

    - **state** (*RefreshExternalCollectionState*)

        The current job state. Possible values are **RefreshPending**, **RefreshInProgress**, **RefreshCompleted**, and **RefreshFailed**. A refresh job transitions from **RefreshInProgress** to **RefreshCompleted** or **RefreshFailed**.

    - **progress** (*string*)

        The completion percentage as an integer between **"0"** and **"100"**.

    - **reason** (*string*)

        The failure reason when **state** is **RefreshFailed**, otherwise an empty string.

    - **external_source** (*string*)

        The external source path captured by the job.

    - **start_time** (*string*)

        The time at which the job started.

    - **end_time** (*string*)

        The time at which the job ended, or an empty string when the job is still running.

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

const progress = await client.getRefreshExternalCollectionProgress({
    job_id: 'job_12345',
});
```
