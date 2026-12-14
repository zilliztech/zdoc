---
title: "zillizcloud_private_endpoint_whitelist（资源） | Cloud"
slug: /terraform/resources/zillizcloud_private_endpoint_whitelist
sidebar_label: "zillizcloud_private_endpoint_whitelist"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于将外部云账号添加到私有端点白名单的 Zilliz Cloud Terraform Provider 资源。 限制： 上游 API 仅支持添加白名单条目，没有列出或删除 API。Read 是空操作 — 无法检测到漂移。Destroy 是空操作 — 白名单条目不会从 Zilliz Cloud 中移除，只会从 Terraform 状态中移除。由于资源 ID 被设置为 project_id，每个项目最多只能声明一个白名单资源。 | Cloud"
sidebar_position: 17
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint_whitelist（资源）

用于将外部云账号添加到私有端点白名单的 Zilliz Cloud Terraform Provider 资源。
限制：
上游 API 仅支持添加白名单条目，没有列出或删除 API。Read 是空操作 — 无法检测到漂移。Destroy 是空操作 — 白名单条目不会从 Zilliz Cloud 中移除，只会从 Terraform 状态中移除。由于资源 ID 被设置为 project_id，每个项目最多只能声明一个白名单资源。

## 示例\{#example-usage}

```terraform
# NOTE: Destroy is a no-op - the whitelist entry is not removed from Zilliz Cloud
# on `terraform destroy`. Manual cleanup via console or support is required.
resource "zillizcloud_private_endpoint_whitelist" "azure" {
  project_id    = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
  region_id     = "azure-eastus2"
  outer_user_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

## Schema\{#schema}

- `id` (字符串) **只读**
- `outer_user_id` (字符串) **必填**\
    外部云账号标识符（Azure Subscription ID、Alibaba/Tencent/Huawei Account ID）。
- `project_id` (字符串) **必填**\
    项目 ID。同时用作资源 ID。
- `region_id` (字符串) **必填**\
    云地域 ID。