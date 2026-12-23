---
title: "zillizcloud_private_endpoint（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_private_endpoint
sidebar_label: "zillizcloud_private_endpoint"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud プロジェクトのプライベート リンク エンドポイントを管理します。 | Cloud"
sidebar_position: 18
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint（リソース）

Zilliz Cloud プロジェクトのプライベート リンク エンドポイントを管理します。

## 使用例\{#example-usage}

```terraform
resource "zillizcloud_private_endpoint" "aws" {
  project_id  = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
  region_id   = "aws-us-west-2"
  endpoint_id = "vpce-072eaf2b4a747c24f"
}

# GCP example — gcp_project_id is required
resource "zillizcloud_private_endpoint" "gcp" {
  project_id     = "proj-xxxxxxxxxxxxxxxxxxxxxxxx"
  region_id      = "gcp-us-west1"
  endpoint_id    = "my-psc-endpoint"
  gcp_project_id = "my-gcp-project"
}
```

## Schema\{#schema}

- `cloud_id` (文字列) **読み取り専用**
- `endpoint_id` (文字列) **必須**\
    VPC エンドポイント ID。
- `endpoint_service` (文字列) **読み取り専用**
- `endpoint_service_status` (文字列) **読み取り専用**
- `endpoint_status` (文字列) **読み取り専用**
- `gcp_project_id` (文字列)\
    GCP プロジェクト ID (GCP リージョンの場合に必須)。
- `id` (文字列) **読み取り専用**
- `project_id` (文字列) **必須**\
    プロジェクト ID。
- `region_id` (文字列) **必須**\
    クラウドリージョン ID。