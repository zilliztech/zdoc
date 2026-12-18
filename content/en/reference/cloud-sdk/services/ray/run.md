---
title: "run() | Cloud"
slug: /cloud-sdk/services/ray/run
sidebar_label: "run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Execute a Python function as a cluster-side Ray driver task (default num_cpus=0 on Ray head). | Cloud"
sidebar_position: 437
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run()

Execute a Python function as a cluster-side Ray driver task (default num_cpus=0 on Ray head).

## Request syntax\{#request-syntax}

```python
run(
    fn: Callable[..., _R],
    num_cpus: float = 0,
    **kwargs,
) -> _R
```

**PARAMETERS:**

- **fn** (*Callable[..., _R]*) -

    **[REQUIRED]**
- **num_cpus** (*float*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*_R*
