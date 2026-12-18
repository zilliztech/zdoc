---
title: "prepare() | Cloud"
slug: /cloud-sdk/services/ray/prepare
sidebar_label: "prepare()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Call ComputeProxy/Prepare(ENGINE_RAY) with version pre-flight checks and poll until READY. | Cloud"
sidebar_position: 436
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# prepare()

Call ComputeProxy/Prepare(ENGINE_RAY) with version pre-flight checks and poll until READY.

## Request syntax\{#request-syntax}

```python
prepare(
    head_cu: int | None = None,
    worker_cu: int | None = None,
    worker_count: int | None = None,
    client_python_version: str | None = None,
    client_engine_version: str | None = None,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> PrepareStatus
```

**PARAMETERS:**

- **head_cu** (*int | None*) -
- **worker_cu** (*int | None*) -
- **worker_count** (*int | None*) -
- **client_python_version** (*str | None*) -
- **client_engine_version** (*str | None*) -
- **rpc_timeout** (*float*) -
- **max_transient_unavailable** (*int*) -
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -
- **target** (*str | None*) -
- **insecure** (*bool | None*) -
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -
- **root_certificates** (*bytes | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*PrepareStatus*
