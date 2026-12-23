---
title: "zillizcloud_project（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_project
sidebar_label: "zillizcloud_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "ID または名前で Zilliz Cloud プロジェクトを返します。クラスターやその他のリソースを作成する際に、デフォルトプロジェクトまたは特定のプロジェクトを参照するために使用します。 | Cloud"
sidebar_position: 44
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_project（データソース）

ID または名前で Zilliz Cloud プロジェクトを返します。クラスターやその他のリソースを作成する際に、デフォルトプロジェクトまたは特定のプロジェクトを参照するために使用します。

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


// specific project
data "zillizcloud_project" "selected_project" {
  id = "proj-xxxxxxxxxxxxxxx"
}

output "selected_project_details" {
  value = data.zillizcloud_project.selected_project
}
```

## Schema\{#schema}

- `create_time` (文字列) **読み取り専用**\
    プロジェクト API から返されるプロジェクトの作成時刻。
- `created_at` (数値) **読み取り専用**\
    作成日時
- `id` (文字列)\
    プロジェクト識別子
- `instance_count` (数値) **読み取り専用**\
    インスタンス数
- `name` (文字列)\
    プロジェクト名
- `org_type` (文字列) **読み取り専用**\
    プロジェクト API から返される組織タイプ。
- `plan` (文字列) **読み取り専用**\
    プロジェクトプラン。
- `project_name` (文字列) **読み取り専用**\
    プロジェクト名
- `region_ids` (セット of 文字列) **読み取り専用**\
    プロジェクトにバインドされたリージョン ID。