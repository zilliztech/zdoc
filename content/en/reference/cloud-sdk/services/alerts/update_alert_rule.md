---
title: "update_alert_rule() | Cloud"
slug: /cloud-sdk/services/alerts/update_alert_rule
sidebar_label: "update_alert_rule()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Updates an alert rule by sending a `PUT` request to `/v2/alertRules/{ALERT_RULE_ID}`. | Cloud"
sidebar_position: 45
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_alert_rule()

Updates an alert rule by sending a `PUT` request to `/v2/alertRules/{ALERT_RULE_ID}`.

## Request syntax\{#request-syntax}

```python
update_alert_rule(
    alert_rule_id: str,
    enabled: bool,
    send_resolved: bool,
    level: str,
    metric_name: str,
    comparison_method: str,
    actions: list[Mapping[str, Any]],
    rule_name: str | None = None,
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

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/alertRules/{ALERT_RULE_ID}`

**PARAMETERS:**

- **alert_rule_id** (*str*) -

    **[REQUIRED]**

    ID of the alert rule.
- **enabled** (*bool*) -

    **[REQUIRED]**

    Controls whether the alert rule is active.
- **send_resolved** (*bool*) -

    **[REQUIRED]**

    Whether the alert rule sends a notification when the alert resolves.
- **level** (*str*) -

    **[REQUIRED]**

    Severity level of the alert rule: `WARNING` or `CRITICAL`.
- **metric_name** (*str*) -

    **[REQUIRED]**

    Name of the metric monitored by the alert rule.
- **comparison_method** (*str*) -

    **[REQUIRED]**

    Comparison operator the alert rule uses when evaluating the monitored metric.
- **actions** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    Actions to perform when the alert rule triggers.
- **rule_name** (*str | None*) -

    Name assigned to the alert rule.
- **window_size** (*str | None*) -

    Time window of the alert rule, in minutes.
- **threshold** (*str | None*) -

    Threshold value against which the alert rule compares the monitored metric.
- **target_instance_ids** (*list[str] | None*) -

    Cluster IDs targeted by the alert rule.
- **repeat_interval_seconds** (*int | None*) -

    Minimum interval, in seconds, between repeated notifications from the alert rule.

**TRANSPORT PARAMETERS:**

Transport keyword arguments are omitted from the parameter list above; the method signature shows which ones the method accepts.

- **extra_query** (*Mapping[str, Any] | None*) -

    Additional query-string parameters merged into the request query. For region-plane operations, values that conflict with the client's `project_id` or `region_id` raise `ContextMismatchError`.
- **extra_body** (*Mapping[str, Any] | None*) -

    Additional JSON body fields merged into the request body on operations that send a body.
- **extra_headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers merged into the request headers.
- **return_raw** (*bool*) -

    Return the full response envelope (`code` and `data`) instead of the unwrapped `data` payload. Not accepted by `iter_*` helpers.
- **timeout** (*float | tuple[float, float] | None*) -

    Request timeout in seconds (`(connect, read)` tuple or a single value); on connect helpers it is passed to the underlying client. `None` uses the client default (`(10.0, 60.0)` for HTTP; SSE requests default to `(10.0, 310.0)`). On polling helpers that also accept `poll_interval`, `timeout` bounds the overall wait and `request_timeout` bounds each HTTP request.
- **max_pages** (*int*) -

    Maximum number of pages walked by `iter_*` helpers.
- **poll_interval** (*float*) -

    Delay in seconds between status polls on helpers that wait for a terminal state.
- **stream** (*bool*) -

    Request a streaming response on streaming methods.

HTTP `GET` requests are retried up to 3 attempts with exponential backoff (`0.5s`, `1.0s`) on timeouts, connection errors, and HTTP `500`/`502`/`503`/`504`; other methods are not retried automatically.

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.alerts.update_alert_rule(
        alert_rule_id="rule-xxxxxxxx",
        rule_name="high-cpu",
        level="CRITICAL",
        metric_name="cpu_usage",
        comparison_method="GREATER_THAN",
        threshold="90",
        window_size="5",
        enabled=True,
        send_resolved=True,
        actions=[{"type": "EMAIL", "config": {"recipients": ["ops@example.com"]}}],
    )
```
