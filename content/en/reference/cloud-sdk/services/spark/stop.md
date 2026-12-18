---
title: "stop() | Cloud"
slug: /cloud-sdk/services/spark/stop
sidebar_label: "stop()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Close the local SparkSession and stop the remote companion Spark cluster immediately. | Cloud"
sidebar_position: 446
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stop()

Close the local SparkSession and stop the remote companion Spark cluster immediately.

Idempotent: returns ``StopStatus(state="STOP_STATE_NOT_FOUND", stopped=False, ...)``
when no active Spark companion cluster is running. Calling ``connect()`` afterwards
starts a fresh cluster (allowing a new CU size if desired).

## Request syntax\{#request-syntax}

```python
stop(
    interrupt: bool = True,
    rpc_timeout: float = 30,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> StopStatus
```

**PARAMETERS:**

- **interrupt** (*bool*) -
- **rpc_timeout** (*float*) -
- **target** (*str | None*) -
- **insecure** (*bool | None*) -
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -
- **root_certificates** (*bytes | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*StopStatus*
