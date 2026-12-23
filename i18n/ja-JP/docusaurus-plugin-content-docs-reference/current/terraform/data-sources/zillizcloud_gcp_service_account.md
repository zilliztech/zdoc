---
title: "zillizcloud_gcp_service_account（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_gcp_service_account
sidebar_label: "zillizcloud_gcp_service_account"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "現在の Zilliz Cloud 組織に関連付けられている GCP サービスアカウントを返します。 | Cloud"
sidebar_position: 39
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_gcp_service_account（データソース）

現在の Zilliz Cloud 組織に関連付けられている GCP サービスアカウントを返します。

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

data "zillizcloud_gcp_service_account" "current" {
}

output "service_account" {
  value = data.zillizcloud_gcp_service_account.current.service_account
}
```

## Schema\{#schema}

- `id` (文字列) **読み取り専用**\
    GCP サービスアカウントの ID。
- `service_account` (文字列) **読み取り専用**\
    GCP サービスアカウント。