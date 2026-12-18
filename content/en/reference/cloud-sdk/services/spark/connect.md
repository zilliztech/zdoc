---
title: "connect() | Cloud"
slug: /cloud-sdk/services/spark/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Prepare the cluster via ComputeProxy/Prepare and return a connected SparkSession. | Cloud"
sidebar_position: 444
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

Prepare the cluster via ComputeProxy/Prepare and return a connected SparkSession.

To select a fixed cluster size, supply executor_cu (1, 2, 4, or 8) and executor_count.
driver_cu defaults to executor_cu. Omit all three to use the service default.
Exiting a ``with client.spark.connect() as spark:`` block only closes the local Spark
session (preserving the warm remote cluster); use ``client.spark.cluster()`` to stop
the remote companion cluster automatically on exit.

## Request syntax\{#request-syntax}

```python
connect(
    driver_cu: int | None = None,
    executor_cu: int | None = None,
    executor_count: int | None = None,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    collect_row_limit: int | None = 100000,
    enable_row_cap: bool = True,
    enable_progress: bool = True,
    enable_cell_tags: bool = True,
    session_tags: Sequence[str] = (),
    max_retries: int | None = None,
    force_rebuild: bool = False,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    user_id: str | None = None,
    session_id: str | None = None,
    params: Mapping[str, str] | None = None,
    frame_output: Callable[[Any], dict[str, Any]] | None = None,
) -> SparkSession
```

**PARAMETERS:**

- **driver_cu** (*int | None*) -
- **executor_cu** (*int | None*) -
- **executor_count** (*int | None*) -
- **rpc_timeout** (*float*) -
- **max_transient_unavailable** (*int*) -
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -
- **collect_row_limit** (*int | None*) -
- **enable_row_cap** (*bool*) -
- **enable_progress** (*bool*) -
- **enable_cell_tags** (*bool*) -
- **session_tags** (*Sequence[str]*) -
- **max_retries** (*int | None*) -
- **force_rebuild** (*bool*) -
- **target** (*str | None*) -
- **insecure** (*bool | None*) -
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -
- **root_certificates** (*bytes | None*) -
- **user_id** (*str | None*) -
- **session_id** (*str | None*) -
- **params** (*Mapping[str, str] | None*) -
- **frame_output** (*Callable[[Any], dict[str, Any]] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*SparkSession*
