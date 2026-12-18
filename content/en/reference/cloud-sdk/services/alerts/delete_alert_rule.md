---
title: "delete_alert_rule() | Cloud"
slug: /cloud-sdk/services/alerts/delete_alert_rule
sidebar_label: "delete_alert_rule()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete Alert Rule (DELETE /v2/alertRules/\\{ALERT_RULE_ID\\}). | Cloud"
sidebar_position: 41
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_alert_rule()

Delete Alert Rule (DELETE /v2/alertRules/\{ALERT_RULE_ID\}).

## Request syntax\{#request-syntax}

```python
delete_alert_rule(
    alert_rule_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/alertRules/{ALERT_RULE_ID}`

**PARAMETERS:**

- **alert_rule_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
