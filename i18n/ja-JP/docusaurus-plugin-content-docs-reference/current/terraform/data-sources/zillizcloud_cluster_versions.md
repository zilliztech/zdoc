---
title: "zillizcloud_cluster_versions（データソース） | Cloud"
slug: /terraform/data-sources/zillizcloud_cluster_versions
sidebar_label: "zillizcloud_cluster_versions"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Dedicated クラスタの作成またはバックアップからの復元に使用できる Milvus のバージョンシリーズとチャネルを一覧表示します。 | Cloud"
sidebar_position: 31
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster_versions（データソース）

Dedicated クラスタの作成またはバックアップからの復元に使用できる Milvus のバージョンシリーズとチャネルを一覧表示します。

## 使用例\{#example-usage}

```terraform
data "zillizcloud_cluster_versions" "create" {
  region_id = "aws-us-east-2"
}

data "zillizcloud_cluster_versions" "restore" {
  backup_id = "backup-xxxxxxxxxxxxxxxx"
}

output "creation_candidates" {
  value = data.zillizcloud_cluster_versions.create.regions
}

output "restore_candidates" {
  value = data.zillizcloud_cluster_versions.restore.regions
}
```

## Schema\{#schema}

- `backup_id` (文字列)\
    リストア対象を問い合わせるためのバックアップ ID。region_id が省略された場合、API がソースリージョンを解決します。
- `region_id` (文字列)\
    問い合わせるリージョン。作成時は必須です。リストア中にバックアップのソースリージョン以外のリージョンを指定すると、空のリストが返されます。
- `regions` (属性 リスト) **読み取り専用**\
    リージョン別にグループ化された利用可能なバージョン。API は最大 1 つのリージョンを返します。リストの順序はデフォルトの選択を意味しません。
    - `region_id` (文字列) **読み取り専用**\
        リージョン ID。
    - `versions` (属性 リスト) **読み取り専用**\
        利用可能な Milvus バージョン。
        - `channel` (文字列) **読み取り専用**\
            バージョンチャネル（GA、PUBLIC_PREVIEW、ORIGIN など）。
        - `milvus_version` (文字列) **読み取り専用**\
            Milvus バージョン系列。