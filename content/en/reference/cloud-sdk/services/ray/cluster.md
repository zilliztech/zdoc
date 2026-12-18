---
title: "cluster() | Cloud"
slug: /cloud-sdk/services/ray/cluster
sidebar_label: "cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Context manager that connects to Ray and calls stop() on exit. | Cloud"
sidebar_position: 434
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cluster()

Context manager that connects to Ray and calls stop() on exit.

Use this when an entire Ray phase should terminate the remote companion cluster
immediately upon leaving the ``with`` block (stopping billing). For interactive
exploration that keeps the warm remote cluster alive across cells, use ``connect()``.

## Request syntax\{#request-syntax}

```python
cluster(
    head_cu: int | None = None,
    worker_cu: int | None = None,
    worker_count: int | None = None,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    reconnect_grace_period: int | None = None,
    force_rebuild: bool = False,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    _metadata: Sequence[tuple[str, str]] | None = None,
    **ray_init_kwargs,
) -> Iterator[ClientContext]
```

**PARAMETERS:**

- **head_cu** (*int | None*) -
- **worker_cu** (*int | None*) -
- **worker_count** (*int | None*) -
- **rpc_timeout** (*float*) -
- **max_transient_unavailable** (*int*) -
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -
- **reconnect_grace_period** (*int | None*) -
- **force_rebuild** (*bool*) -
- **target** (*str | None*) -
- **insecure** (*bool | None*) -
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -
- **root_certificates** (*bytes | None*) -
- **_metadata** (*Sequence[tuple[str, str]] | None*) -
- **ray_init_kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[ClientContext]*
