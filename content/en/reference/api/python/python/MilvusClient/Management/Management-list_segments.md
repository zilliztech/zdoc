---
title: "list_segments() | Python"
slug: /python/python/Management-list_segments
sidebar_label: "list_segments()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"This operation lists a collection's segments still retained in the requested lifecycle states. | Python"
type: docx
token: XQaYdrunfo03uZxNvv9csRTGnYc
sidebar_position: 28
keywords: 
  - vector database open source
  - open source vector db
  - vector database example
  - rag vector database
  - zilliz
  - zilliz cloud
  - cloud
  - list_segments()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# list_segments()

This operation lists the collection segments that are still retained in the requested lifecycle states.

<Admonition type="info" icon="📘" title="Notes">

Dropped segment metadata is subject to server-side garbage collection. Callers that need lineage history must poll and cache it during the retention window.

</Admonition>

## Request Syntax\{#request-syntax}

```python
client.list_segments(
    collection_name: str,
    states: Optional[Sequence[SegmentState]] = None,
    timeout: Optional[float] = None
) -> List[SegmentInfo]
```

**PARAMETERS:**

- **collection_name** (*str*)

    **[REQUIRED]**

    The name of the collection.

- **states** (*Optional[Sequence[[SegmentState](./Collections-SegmentState)]]*)

    The segment states to include in the result. When omitted, the default retained states are used: **Growing**, **Sealed**, **Flushing**, **Flushed**, **Importing**, and **Dropped**.

- **timeout** (*float* | *None*)

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

**RETURN TYPE:**

*List[SegmentInfo]*

**RETURNS:**

A list of segment information objects with the following members:

- **segment_id** (*int*)

    The ID of the segment.

- **collection_id** (*int*)

    The ID of the collection that the segment belongs to.

- **collection_name** (*str*)

    The name of the collection that the segment belongs to.

- **num_rows** (*int*)

    The number of rows in the segment.

- **is_sorted** (*bool*)

    Whether the data in the segment is sorted.

- **state** (*[SegmentState](./Collections-SegmentState)*)

    The lifecycle state of the segment.

- **level** (*SegmentLevel*)

    The storage level of the segment.

- **storage_version** (*int*)

    The storage version of the segment.

- **partition_id** (*int*)

    The ID of the partition that the segment belongs to.

- **insert_channel** (*str*)

    The insert channel that the segment data was written to.

- **compaction_from** (*List[int]*)

    The IDs of the segments that this segment was compacted from.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import MilvusClient, DataType, SegmentState

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and insert data so that segments are created
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
client.create_collection(collection_name="my_collection", schema=schema)
client.insert(collection_name="my_collection", data=[{"id": 1, "vector": [0.1, 0.2, 0.3]}])
client.flush(collection_name="my_collection")

segments = client.list_segments(collection_name="my_collection")
for seg in segments:
    print(f"Segment {seg.segment_id}: state={seg.state}")

# List only sealed and flushed segments
segments = client.list_segments(
    collection_name="my_collection",
    states=[SegmentState.Sealed, SegmentState.Flushed],
)
```

## Related methods\{#related-methods}

- [list_persistent_segments()](./Management-list_persistent_segments)

- [list_loaded_segments()](./Management-list_loaded_segments)

- [compact()](./Management-compact)

- [get_compaction_plans()](./Management-get_compaction_plans)
