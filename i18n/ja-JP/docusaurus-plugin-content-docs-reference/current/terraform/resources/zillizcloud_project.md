---
title: "zillizcloud_project（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_project
sidebar_label: "zillizcloud_project"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Zilliz Cloud のプロジェクトを管理します。 このリソースを使用すると、プロジェクトを作成および管理できます。 一般的なユースケース: 特定の料金プランタイプとリージョンバインディングでプロジェクトを作成することです。 プロジェクトのリージョンバインディングは追加専用です。プロジェクト API はプロジェクトにリージョンを追加できますが削除はできないため、region_ids から値を削除すると、変更を黙って無視するのではなく Terraform エラーが返されます。 | Cloud"
sidebar_position: 20
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_project（リソース）

Zilliz Cloud のプロジェクトを管理します。
このリソースを使用すると、プロジェクトを作成および管理できます。
一般的なユースケース: 特定の料金プランタイプとリージョンバインディングでプロジェクトを作成することです。
プロジェクトのリージョンバインディングは追加専用です。プロジェクト API はプロジェクトにリージョンを追加できますが削除はできないため、region_ids から値を削除すると、変更を黙って無視するのではなく Terraform エラーが返されます。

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

# Create a new project with an Enterprise plan and an initial region binding
resource "zillizcloud_project" "example" {
  project_name = "project-099"
  plan         = "Enterprise"
  region_ids   = ["aws-us-west-2"]
}

# You can reference the project ID in other resources
output "project_id" {
  value = zillizcloud_project.example.id
}
```

## Schema\{#schema}

- `id` (文字列) **読み取り専用**\
    プロジェクトの一意の識別子。サービスによって自動生成されます。
- `plan` (文字列)\
    プロジェクトのプランタイプ。有効な値は "Standard"、"Enterprise"、"BusinessCritical" です。デフォルトでは、プランは "Enterprise" です。
- `project_name` (文字列) **必須**\
    作成するプロジェクトの名前。アカウント内で一意である必要があります。
- `region_ids` (セット of 文字列)\
    プロジェクトにバインドするリージョン ID。プロジェクト API はリージョンの追加はできますが削除はできないため、リージョン ID は追加専用です。