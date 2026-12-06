---
title: "compact() | Node.js"
slug: /node/node/Management-compact
sidebar_label: "compact()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation compacts and merges small segments into a larger one to save memory usage and improve search performance. | Node.js"
type: docx
token: DCK5d56UZop0kGxpQu8cLqlvndg
sidebar_position: 2
keywords: 
  - hybrid search
  - lexical search
  - nearest neighbor search
  - Agentic RAG
  - zilliz
  - zilliz cloud
  - cloud
  - compact()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# compact()

This operation compacts and merges small segments into a larger one to save memory usage and improve search performance.

```javascript
await milvusClient.compact(data)
```

## Request Syntax\{#request-syntax}

```javascript
milvusClient.compact({
    collection_name: string,
    db_name?: string,
    timetravel?: number | string,
    majorCompaction?: boolean,
    partition_id?: number | string,
    channel?: string,
    segment_ids?: number[],
    l0Compaction?: boolean,
    target_size?: number | string,
    timeout?: number,
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of the collection to compact.

- **db_name** (*string*) -

    The name of the database that holds the target collection.

- **timetravel** (*number* | *string*) -

    A timestamp in the past. Compaction drops the deleted data committed before this timestamp.

- **majorCompaction** (*boolean*) -

    Whether to run a major compaction that also compacts the deleted data of the collection.

- **partition_id** (*number* | *string*) -

    The ID of the partition to compact.

- **channel** (*string*) -

    The message channel of the segments to compact.

- **segment_ids** (*number[]*) -

    A list of segment IDs to compact.

- **l0Compaction** (*boolean*) -

    Whether to run an L0-level compaction.

- **target_size** (*number* | *string*) -

    The target size of the compacted segments.

- **timeout** (*number*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

<NextChannel action="include">

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the collection to compact.

- **db_name** (*string*)

    The name of the database that holds the target collection.

- **timetravel** (*number* | *string*)

    A timestamp in the past. Compaction drops the deleted data committed before this timestamp.

- **majorCompaction** (*boolean*)

    Whether to run a major compaction that also compacts the deleted data of the collection.

- **partition_id** (*number* | *string*)

    The ID of the partition to compact.

- **channel** (*string*)

    The message channel of the segments to compact.

- **segment_ids** (*number[]*)

    A list of segment IDs to compact.

- **l0Compaction** (*boolean*)

    Whether to run an L0-level compaction.

- **target_size** (*number* | *string*)

    The target size of the compacted segments.

- **timeout** (*number*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

</NextChannel>

**RETURNS:**

*Promise&lt;CompactionResponse&gt;*

This method returns a promise that resolves to a **CompactionResponse** object.

```javascript
{
    compactionID: string,
    compactionPlanCount: number,
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **compactionID** (*string*) -
The identifier of the compaction operation. Pass this value to `getCompactionState()` or `getCompactionStateWithPlans()` to poll progress.

- **compactionPlanCount** (*number*) -
The number of compaction plans generated for this operation.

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

- **compactionID** (*string*)
The identifier of the compaction operation. Pass this value to `getCompactionState()` or `getCompactionStateWithPlans()` to poll progress.

- **compactionPlanCount** (*number*)
The number of compaction plans generated for this operation.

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
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
 const resStatus = await milvusClient.compact({
      collection_name: 'my_collection',
 });
```
