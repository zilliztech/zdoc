---
title: "channel_builder() | Cloud"
slug: /cloud-sdk/services/spark/channel_builder
sidebar_label: "channel_builder()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Build a Spark Connect ChannelBuilder wired to CoreClient dynamic credentials. | Cloud"
sidebar_position: 441
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# channel_builder()

Build a Spark Connect ChannelBuilder wired to CoreClient dynamic credentials.

## Request syntax\{#request-syntax}

```python
channel_builder(
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    user_id: str | None = None,
    session_id: str | None = None,
    params: Mapping[str, str] | None = None,
) -> _ChannelBuilderBase
```

**PARAMETERS:**

- **target** (*str | None*) -
- **insecure** (*bool | None*) -
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -
- **root_certificates** (*bytes | None*) -
- **user_id** (*str | None*) -
- **session_id** (*str | None*) -
- **params** (*Mapping[str, str] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*_ChannelBuilderBase*
