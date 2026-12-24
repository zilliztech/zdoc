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
description: "Creates an alert rule through a `POST` request to `/v2/alertRules`. | Cloud"
sidebar_position: 40
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_alert_rule()

Creates an alert rule through a `POST` request to `/v2/alertRules`.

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

    Identifier of the Zilliz Cloud project in which the alert rule is created.
- **enabled** (*bool*) -

    **[REQUIRED]**

    Controls whether the new alert rule is enabled.
- **send_resolved** (*bool*) -

    **[REQUIRED]**

    Controls whether a notification is sent once the alert rule resolves.
- **level** (*str*) -

    **[REQUIRED]**

    Severity assigned to the alert rule, either `WARNING` or `CRITICAL`.
- **metric_name** (*str*) -

    **[REQUIRED]**

    Metric monitored by this alert rule.
- **comparison_method** (*str*) -

    **[REQUIRED]**

    Operator that the alert rule uses to compare the monitored metric against the threshold.
- **actions** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    List of actions to execute when the alert rule fires.
- **rule_name** (*str | None*) -

    Optional name assigned to the alert rule.
- **metric_unit** (*str | None*) -

    Measurement unit for the monitored alert metric.
- **window_size** (*str | None*) -

    Time window, expressed in minutes, used by the alert rule.
- **threshold** (*str | None*) -

    Threshold value that the alert rule compares against.
- **target_instance_ids** (*list[str] | None*) -

    IDs of the clusters that the alert rule targets.
- **repeat_interval_seconds** (*int | None*) -

    Shortest interval, in seconds, between repeated notifications for the alert.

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
    result = client.alerts.create_alert_rule(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        rule_name="high-cpu",
        level="WARNING",
        metric_name="cpu_usage",
        comparison_method="GREATER_THAN",
        threshold="80",
        window_size="5",
        metric_unit="percent",
        enabled=True,
        send_resolved=True,
        actions=[{"type": "EMAIL", "config": {"recipients": ["ops@example.com"]}}],
    )
```
