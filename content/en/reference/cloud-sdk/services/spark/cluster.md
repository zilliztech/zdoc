---
title: "cluster() | Cloud"
slug: /cloud-sdk/services/spark/cluster
sidebar_label: "cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Context manager that connects a SparkSession and calls stop() on exit. | Cloud"
sidebar_position: 443
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cluster()

Context manager that connects a SparkSession and calls stop() on exit.

Use this when an entire Spark phase should terminate the remote companion cluster
immediately upon leaving the ``with`` block (stopping billing). For interactive
exploration that keeps the warm remote cluster alive across cells, use ``connect()``.

## Request syntax\{#request-syntax}

```python
cluster(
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
    interrupt: bool = True,
) -> Iterator[SparkSession]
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
- **interrupt** (*bool*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[SparkSession]*
