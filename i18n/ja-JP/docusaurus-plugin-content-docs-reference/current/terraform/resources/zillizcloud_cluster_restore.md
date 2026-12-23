---
title: "zillizcloud_cluster_restore（リソース） | Cloud"
slug: /terraform/resources/zillizcloud_cluster_restore
sidebar_label: "zillizcloud_cluster_restore"
sidebar_class_name: verbatim-label
beta: false
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "既存のバックアップを、ソースクラスターのリージョン内の新しい Dedicated クラスターに復元します。名前、説明、CU サイズはその場で更新されます。ソース、バックアップ、ターゲットプロジェクト、コレクションステータス、バージョン選択を変更すると、クラスターが置き換えられ、復元後に追加されたデータが削除される可能性があります。復元ジョブを追跡するには、ターゲットプロジェクトに対する observability read 権限が必要です。失敗またはキャンセルされたジョブは apply を失敗させ、記録されたターゲットを自動削除から保護します。ターゲットが消失した場合、後続の plan で復元を再試行できます。監視タイムアウトが発生すると、ターゲットとジョブが警告付きで記録されるため、refresh で追跡を再開できます。成功が確認されるまでは、ジョブ読み取りの失敗により refresh と apply がブロックされます。 | Cloud"
sidebar_position: 9
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
---

# zillizcloud_cluster_restore（リソース）

既存のバックアップを、ソースクラスターのリージョン内の新しい Dedicated クラスターに復元します。名前、説明、CU サイズはその場で更新されます。ソース、バックアップ、ターゲットプロジェクト、コレクションステータス、バージョン選択を変更すると、クラスターが置き換えられ、復元後に追加されたデータが削除される可能性があります。復元ジョブを追跡するには、ターゲットプロジェクトに対する observability read 権限が必要です。失敗またはキャンセルされたジョブは apply を失敗させ、記録されたターゲットを自動削除から保護します。ターゲットが消失した場合、後続の plan で復元を再試行できます。監視タイムアウトが発生すると、ターゲットとジョブが警告付きで記録されるため、refresh で追跡を再開できます。成功が確認されるまでは、ジョブ読み取りの失敗により refresh と apply がブロックされます。

## 使用例\{#example-usage}

```terraform
resource "zillizcloud_cluster_restore" "from_backup" {
  source_cluster_id = "in01-xxxxxxxxxxxxxxxx"
  backup_id         = "backup-xxxxxxxxxxxxxxxx"
  project_id        = "proj-xxxxxxxxxxxxxxxx"
  cluster_name      = "restored-cluster"
  cu_size           = 1

  # Choose a version returned by the restore candidates query for this backup.
  version = {
    milvus_version = "2.6.x"
    channel        = "ORIGIN"
  }

  timeouts {
    create = "60m"
  }
}

output "restore_status" {
  value = zillizcloud_cluster_restore.from_backup.restore_status
}
```

## Schema\{#schema}

- `backup_id` (文字列) **必須**\
    復元するバックアップの ID。
- `cluster_name` (文字列) **必須**\
    復元後のクラスタの名前。
- `collection_status` (文字列)\
    復元されたコレクションを KEEP するか RELEASE するか。デフォルトは RELEASE です。
- `connect_address` (文字列) **読み取り専用**\
    復元後のクラスタのエンドポイント。
- `cu_size` (数値) **必須**\
    復元後のクラスタのコンピューティングユニット数。
- `description` (文字列)\
    復元後のクラスタの説明。省略した場合、現在の説明が維持されます。
- `id` (文字列) **読み取り専用**\
    新しいクラスタの ID。
- `job_id` (文字列) **読み取り専用**\
    非同期復元ジョブの ID。
- `milvus_version` (文字列) **読み取り専用**\
    復元後のクラスタが現在報告している Milvus バージョン系列。
- `password` (文字列) **読み取り専用**\
    リストアの送信時に返されるデフォルトのデータベースパスワード。
- `project_id` (文字列) **必須**\
    ターゲットプロジェクトの ID。
- `region_id` (文字列) **読み取り専用**\
    リストアされたクラスターのリージョン。
- `restore_status` (文字列) **読み取り専用**\
    最新の既知のリストアジョブステータス。待機がタイムアウトした場合、Terraform は受け付けられたクラスターとジョブを記録し、リフレッシュでそれらの追跡を継続できるようにします。
- `restore_version_policy` (文字列)\
    LATEST または ORIGINAL ポリシーを使用してリストアします。version と競合します。API のデフォルトを使用するには両方を省略します。
- `source_cluster_id` (文字列) **必須**\
    バックアップを所有するクラスターの ID。
- `timeouts` (ブロック)
    - `create` (文字列)\
        復元の完了を待機する時間。デフォルトは 45 分です。送信後にタイムアウトすると警告が発生し、クラスター ID とジョブ ID は state に保持されます。
    - `delete` (文字列)\
        削除リクエストに許可される時間。デフォルトは 2 分です。
    - `update` (文字列)\
        クラスターの変更を適用する時間。デフォルトは 30 分です。
- `username` (文字列) **読み取り専用**\
    リストアの送信時に返されるデフォルトのデータベースユーザー名。
- `version` (属性)\
    このバックアップの候補から選択された明示的なバージョン。restore_version_policy と競合します。
    - `channel` (文字列) **必須**\
        選択された Milvus バージョンのチャネル。
    - `milvus_version` (文字列) **必須**\
        `2.6.x` などの Milvus バージョンシリーズ。

## インポート\{#import}

次の構文を使用してインポートできます：

```shell
# Import an existing restored cluster without starting a new restore.
# Use target_cluster_id,source_cluster_id,backup_id for a configuration using restore defaults.
terraform import zillizcloud_cluster_restore.from_backup 'in01-target,in01-source,backup-abcdefghijklmnop'

# Append job_id,collection_status,version_or_policy when the configuration uses those settings.
# Leave an optional position empty to skip it. The collection status defaults to RELEASE.
# version_or_policy accepts a series and channel separated by a colon, or ORIGINAL or LATEST.
# Use the values from the original restore and verify that the next plan has no replacement.
terraform import zillizcloud_cluster_restore.from_backup 'in01-target,in01-source,backup-abcdefghijklmnop,job-abcdefghijklmnop,RELEASE,2.6.x:ORIGIN'

# Import reads the existing cluster. The credentials from the original restore are unavailable.
# If a restore failed and the target still exists, inspect it before deleting it outside Terraform.
# A later apply can retry after the failed target has been removed.
```