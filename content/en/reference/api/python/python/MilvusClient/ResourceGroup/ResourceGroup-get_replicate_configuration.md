---
title: "get_replicate_configuration() | Python"
slug: /python/python/ResourceGroup-get_replicate_configuration
sidebar_label: "get_replicate_configuration()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation retrieves the current cross-cluster replication topology and settings from Milvus. | Python"
type: origin
token: shared-ResourceGroup-get_replicate_configuration
displayed_sidebar: pythonSidebar

---

# get_replicate_configuration()

This operation retrieves the current cross-cluster replication topology and settings from Milvus.

## Request Syntax\{#request-syntax}

```python
get_replicate_configuration(
    self,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**PARAMETERS:**

- **timeout** (*Optional[float]*)

    The timeout for this operation in seconds.

- **kwargs** (*dict*)

    Additional request options passed to the underlying RPC.

**RETURN TYPE:**

*ReplicateConfiguration*

**RETURNS:**

The current replication configuration, including cluster definitions and cross-cluster topology.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    Raised when replication metadata cannot be fetched or the request fails.

## Example\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

config = client.get_replicate_configuration()
print(config)
```
