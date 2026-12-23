---
title: "zillizcloud_byoc_i_project_agent（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_byoc_i_project_agent
sidebar_label: "zillizcloud_byoc_i_project_agent"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "プロジェクトエージェントを管理するための BYOC-I プロジェクトエージェントリソースです。 | Cloud"
sidebar_position: 4
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_byoc_i_project_agent（リソース）

プロジェクトエージェントを管理するための BYOC-I プロジェクトエージェントリソースです。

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


resource "zillizcloud_byoc_i_project_agent" "this" {
  project_id    = "<project_id from zillizcloud_byoc_i_project_settings>"
  data_plane_id = "<data_plane_id from zillizcloud_byoc_i_project_settings>"
}
```

## Schema\{#schema}

- `data_plane_id` (文字列) **必須**\
    データプレーンの ID
- `id` (文字列) **読み取り専用**\
    エージェント識別子
- `project_id` (文字列) **必須**\
    プロジェクトの ID
- `status` (文字列) **読み取り専用**\
    BYOC エージェントのステータス
- `timeouts` (ブロック)
    - `create` (文字列)\
        数字と単位の接尾辞からなる、[期間として解析可能](https://pkg.go.dev/time#ParseDuration)な文字列です（例: "30s" や "2h45m"）。有効な時間単位は "s"（秒）、"m"（分）、"h"（時間）です。
- `wait_until_ready` (ブール値)\
    BYOC エージェントが準備完了になるまで待機します