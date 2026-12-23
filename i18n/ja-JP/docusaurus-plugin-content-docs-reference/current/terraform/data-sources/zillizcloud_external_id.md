---
title: "zillizcloud_external_id（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_external_id
sidebar_label: "zillizcloud_external_id"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "現在の Zilliz Cloud 組織の外部 ID を返します。 | Cloud"
sidebar_position: 38
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_external_id（データソース）

現在の Zilliz Cloud 組織の外部 ID を返します。

## 使用例\{#example-usage}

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

data "zillizcloud_external_id" "current" {
}

output "external_id" {
  value = data.zillizcloud_external_id.current.external_id
}
```

## Schema\{#schema}

- `external_id` (文字列) **読み取り専用**\
    外部 ID。
- `id` (文字列) **読み取り専用**\
    外部 ID の ID。