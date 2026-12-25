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
description: "通过向 `/v2/alertRules` 发送 `POST` 请求创建告警规则。 | Cloud"
sidebar_position: 40
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_alert_rule()

通过向 `/v2/alertRules` 发送 `POST` 请求创建告警规则。

## 请求语法\{#request-syntax}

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

**RESTFUL API:** 同一操作见 RESTful API 参考： [RESTful API](/reference/restful) — `POST /v2/alertRules`

**参数:**

- **project_id** (*str*) -

    **[REQUIRED]**

    创建告警规则的 Zilliz Cloud 项目的标识符。
- **enabled** (*bool*) -

    **[REQUIRED]**

    控制是否启用新告警规则。
- **send_resolved** (*bool*) -

    **[REQUIRED]**

    控制是否在告警规则解除后发送通知。
- **level** (*str*) -

    **[REQUIRED]**

    分配给告警规则的严重程度，取值为 `WARNING` 或 `CRITICAL`。
- **metric_name** (*str*) -

    **[REQUIRED]**

    此告警规则所监控的指标。
- **comparison_method** (*str*) -

    **[REQUIRED]**

    告警规则用于将所监控指标与阈值进行比较的运算符。
- **actions** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    告警规则触发时要执行的操作列表。
- **rule_name** (*str | None*) -

    为告警规则指定的可选名称。
- **metric_unit** (*str | None*) -

    所监控告警指标的度量单位。
- **window_size** (*str | None*) -

    告警规则使用的时间窗口，以分钟为单位。
- **threshold** (*str | None*) -

    告警规则用于比较的阈值。
- **target_instance_ids** (*list[str] | None*) -

    告警规则所针对的集群 ID。
- **repeat_interval_seconds** (*int | None*) -

    该告警重复通知之间的最短间隔，以秒为单位。

**传输层参数:**

传输关键字参数未在上方参数列表中列出；方法签名显示了该方法接受哪些参数。

- **extra_query** (*Mapping[str, Any] | None*) -

    合并到请求查询中的额外查询字符串参数。对于区域平面操作，与客户端的 `project_id` 或 `region_id` 冲突的值会引发 `ContextMismatchError`。
- **extra_body** (*Mapping[str, Any] | None*) -

    在发送请求体的操作中，合并到请求体中的额外 JSON 体字段。
- **extra_headers** (*Mapping[str, str] | None*) -

    合并到请求头中的额外 HTTP 头。
- **return_raw** (*bool*) -

    返回完整响应信封（`code` 和 `data`），而不是解包后的 `data` 负载。`iter_*` 辅助方法不接受此参数。
- **timeout** (*float | tuple[float, float] | None*) -

    请求超时时间（秒）（`(connect, read)` 元组或单个值）；在连接辅助方法上，它会传递给底层客户端。`None` 使用客户端默认值（HTTP 为 `(10.0, 60.0)`；SSE 请求默认为 `(10.0, 310.0)`）。在同样接受 `poll_interval` 的轮询辅助方法上，`timeout` 限制总等待时间，而 `request_timeout` 限制每个 HTTP 请求。
- **max_pages** (*int*) -

    `iter_*` 辅助方法遍历的最大页数。
- **poll_interval** (*float*) -

    在等待终止状态的辅助方法上，状态轮询之间的延迟秒数。
- **stream** (*bool*) -

    在流式方法上请求流式响应。

HTTP `GET` 请求在超时、连接错误以及 HTTP `500`/`502`/`503`/`504` 时最多重试 3 次，采用指数退避（`0.5s`、`1.0s`）；其他方法不会自动重试。

**返回类型:**

*Any*

## 示例\{#example}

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
