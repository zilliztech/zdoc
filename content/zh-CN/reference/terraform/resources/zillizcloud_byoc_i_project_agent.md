---
title: "zillizcloud_byoc_i_project_agent（资源） | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project_agent
sidebar_label: "zillizcloud_byoc_i_project_agent"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "用于管理项目 Agent 的 BYOC-I Project Agent 资源。 | Cloud"
sidebar_position: 4
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_agent（资源）

用于管理项目 Agent 的 BYOC-I Project Agent 资源。

## 示例\{#example-usage}

```terraform
terraform {
  required_providers {
    zillizcloud = {
      source = "zilliztech/zillizcloud"
    }
  }
}

provider "zillizcloud" {
}


resource "zillizcloud_byoc_i_project_agent" "this" {
  project_id    = "<project_id from zillizcloud_byoc_i_project_settings>"
  data_plane_id = "<data_plane_id from zillizcloud_byoc_i_project_settings>"
}
```

## Schema\{#schema}

- `data_plane_id` (字符串) **必填**\
    数据平面的 ID
- `id` (字符串) **只读**\
    Agent 标识符
- `project_id` (字符串) **必填**\
    项目的 ID
- `status` (字符串) **只读**\
    BYOC Agent 的状态
- `timeouts` (块)
    - `create` (字符串)\
        由数字和单位后缀组成、可[解析为时长](https://pkg.go.dev/time#ParseDuration)的字符串，例如 "30s" 或 "2h45m"。有效的时间单位包括 "s"（秒）、"m"（分钟）和 "h"（小时）。
- `wait_until_ready` (布尔值)\
    等待直至 BYOC Agent 就绪