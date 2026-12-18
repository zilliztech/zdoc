---
title: "close() | Cloud"
slug: /cloud-sdk/services/spark/close
sidebar_label: "close()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Close the local SparkSession without stopping the remote companion Spark cluster. | Cloud"
sidebar_position: 442
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# close()

Close the local SparkSession without stopping the remote companion Spark cluster.

## Request syntax\{#request-syntax}

```python
close(
    interrupt: bool = True,
) -> None
```

**PARAMETERS:**

- **interrupt** (*bool*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*None*
