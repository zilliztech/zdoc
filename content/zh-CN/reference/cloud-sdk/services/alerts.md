---
title: "alerts | Cloud"
slug: /cloud-sdk/services/alerts
sidebar_label: "alerts"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于与告警相关的全局控制面操作的生成客户端。 | Cloud"
sidebar_position: 39
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# alerts

用于与告警相关的全局控制面操作的生成客户端。

`zilliz_sdk.control._generated.global_plane.alerts` 模块中的 `GeneratedAlertsClient` 类暴露 alerts 服务生成的全局控制平面操作。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.alerts.GeneratedAlertsClient
```

- 客户端: `GeneratedAlertsClient` — `client.alerts`
- 全局控制面

## 方法\{#methods}
- [`create_alert_rule()`](./alerts/create_alert_rule.md)
- [`delete_alert_rule()`](./alerts/delete_alert_rule.md)
- [`export_cluster_metrics()`](./alerts/export_cluster_metrics.md)
- [`iter_alert_rules()`](./alerts/iter_alert_rules.md)
- [`list_alert_rules()`](./alerts/list_alert_rules.md)
- [`update_alert_rule()`](./alerts/update_alert_rule.md)
