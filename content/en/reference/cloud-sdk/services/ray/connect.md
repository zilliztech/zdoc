---
title: "connect() | Cloud"
slug: /cloud-sdk/services/ray/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Prepare the Ray cluster via ComputeProxy/Prepare (with 50ms version pre-flight) and connect via ray.init(). | Cloud"
sidebar_position: 435
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

Prepare the Ray cluster via ComputeProxy/Prepare (with 50ms version pre-flight) and connect via ray.init().

To select a fixed cluster size, supply worker_cu (1, 2, 4, or 8) and worker_count.
head_cu defaults to worker_cu. Omit all three to use the service default.
Exiting a ``with client.ray.connect() as ray_ctx:`` block only disconnects the local Ray
Client session (preserving the warm remote cluster); use ``client.ray.cluster()`` to
stop the remote companion cluster automatically on exit.

## Request syntax\{#request-syntax}

```python
connect(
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
) -> ClientContext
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

*ClientContext*
