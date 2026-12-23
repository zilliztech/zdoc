---
title: "zillizcloud_volume（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_volume
sidebar_label: "zillizcloud_volume"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud プロジェクトのボリュームを管理します。 | Cloud"
sidebar_position: 25
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_volume（リソース）

Zilliz Cloud プロジェクトのボリュームを管理します。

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

resource "zillizcloud_volume" "managed" {
  project_id  = "proj-example"
  region_id   = "aws-us-west-2"
  volume_name = "terraform-managed-volume"
}

resource "zillizcloud_volume" "external" {
  project_id             = "proj-example"
  region_id              = "aws-us-west-2"
  volume_name            = "terraform-external-volume"
  type                   = "EXTERNAL"
  storage_integration_id = "storage-integration-example"
  path                   = "terraform/external-volume/"
}
```

## Schema\{#schema}

- `create_time` (文字列) **読み取り専用**\
    ボリュームの作成時刻。
- `id` (文字列) **読み取り専用**\
    Terraform リソース ID として使用されるボリューム名。
- `path` (文字列)\
    ストレージパス。指定する場合は、空であるか '/' で終わる必要があります。
- `project_id` (文字列) **必須**\
    プロジェクト ID。
- `region_id` (文字列) **必須**\
    クラウドリージョン ID。
- `status` (文字列) **読み取り専用**\
    現在のボリュームステータス。
- `storage_integration_id` (文字列)\
    外部ボリュームのストレージ統合 ID。
- `type` (文字列)\
    ボリュームタイプ。有効な値は MANAGED および EXTERNAL です。
- `volume_name` (文字列) **必須**\
    ボリューム名。