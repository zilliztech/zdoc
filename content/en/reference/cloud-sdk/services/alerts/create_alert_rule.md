---
title: "create_alert_rule() | Cloud"
slug: /cloud-sdk/services/alerts/create_alert_rule
sidebar_label: "create_alert_rule()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Alert Rule (POST /v2/alertRules). | Cloud"
sidebar_position: 40
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_alert_rule()

Create Alert Rule (POST /v2/alertRules).

## Request syntax\{#request-syntax}

```python
create_alert_rule(
    project_id: str,
    enabled: bool,
    send_resolved: bool,
    level: str,
    metric_name: str,
    comparison_method: str,
    actions: list[Mapping[str, Any]],
    rule_name: str | None = None,
    metric_unit: str | None = None,
    window_size: str | None = None,
    threshold: str | None = None,
    target_instance_ids: list[str] | None = None,
    repeat_interval_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/alertRules`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **enabled** (*bool*) -

    **[REQUIRED]**
- **send_resolved** (*bool*) -

    **[REQUIRED]**
- **level** (*str*) -

    **[REQUIRED]**
- **metric_name** (*str*) -

    **[REQUIRED]**
- **comparison_method** (*str*) -

    **[REQUIRED]**
- **actions** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**
- **rule_name** (*str | None*) -
- **metric_unit** (*str | None*) -
- **window_size** (*str | None*) -
- **threshold** (*str | None*) -
- **target_instance_ids** (*list[str] | None*) -
- **repeat_interval_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
