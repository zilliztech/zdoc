---
title: "zillizcloud_private_endpoint_whitelist（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_private_endpoint_whitelist
sidebar_label: "zillizcloud_private_endpoint_whitelist"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "外部クラウド アカウントをプライベート リンク エンドポイントのホワイトリストに追加します。 制限事項: 上流 API はホワイトリスト エントリの追加のみをサポートし、一覧取得または削除 API はありません。Read はノーオペレーションです — ドリフトを検出できません。Destroy はノーオペレーションです — ホワイトリスト エントリは Zilliz Cloud から削除されず、Terraform 状態からのみ削除されます。リソース ID が project_id に設定されているため、プロジェクトごとに宣言できるホワイトリスト リソースは最大 1 つです。 | Cloud"
sidebar_position: 19
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_private_endpoint_whitelist（リソース）

外部クラウド アカウントをプライベート リンク エンドポイントのホワイトリストに追加します。
制限事項:
上流 API はホワイトリスト エントリの追加のみをサポートし、一覧取得または削除 API はありません。Read はノーオペレーションです — ドリフトを検出できません。Destroy はノーオペレーションです — ホワイトリスト エントリは Zilliz Cloud から削除されず、Terraform 状態からのみ削除されます。リソース ID が project_id に設定されているため、プロジェクトごとに宣言できるホワイトリスト リソースは最大 1 つです。

## 使用例\{#example-usage}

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

- `id` (文字列) **読み取り専用**
- `outer_user_id` (文字列) **必須**\
    外部クラウドアカウント識別子 (Azure サブスクリプション ID、Alibaba/Tencent/Huawei アカウント ID)。
- `project_id` (文字列) **必須**\
    プロジェクト ID。リソース ID も兼ねます。
- `region_id` (文字列) **必須**\
    クラウドリージョン ID。