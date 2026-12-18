---
title: "stop() | Cloud"
slug: /cloud-sdk/services/ray/stop
sidebar_label: "stop()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Close the local Ray Client session and stop the remote companion Ray cluster immediately. | Cloud"
sidebar_position: 439
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stop()

Close the local Ray Client session and stop the remote companion Ray cluster immediately.

Idempotent: returns ``StopStatus(state="STOP_STATE_NOT_FOUND", stopped=False, ...)``
when no active Ray companion cluster is running. Calling ``connect()`` afterwards
starts a fresh cluster (allowing a new CU size if desired).

## Request syntax\{#request-syntax}

```python
stop(
    rpc_timeout: float = 30,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> StopStatus
```

**PARAMETERS:**

- **rpc_timeout** (*float*) -
- **target** (*str | None*) -
- **insecure** (*bool | None*) -
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -
- **root_certificates** (*bytes | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*StopStatus*
