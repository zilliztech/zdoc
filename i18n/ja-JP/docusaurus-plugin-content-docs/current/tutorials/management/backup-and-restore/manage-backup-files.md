---
title: "バックアップファイルの管理 | Cloud"
slug: /manage-backup-files
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "既存のバックアップファイルを表示、名前変更、削除する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-backup-files
sidebar_label: "バックアップファイルの管理"
sidebar_position: 117
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-backup-files/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# バックアップファイルの管理

このガイドでは、既存のバックアップファイルを表示、名前変更、削除する方法について説明します。


<Admonition type="info" title="Notes">

この機能は **Dedicated** クラスターでのみ利用できます。

</Admonition>


## 制限事項\{#limits}

- **アクセス制御**: プロジェクト管理者、組織のオーナー、またはバックアップ権限を持つカスタムロールである必要があります。

## バックアップファイルを表示する\{#view-backup-files}

完了済みまたは進行中のすべてのバックアップファイルの一覧を表示し、詳細を確認できます。

### Web コンソールを使用する\{#via-web-console}

Zilliz Cloud Web コンソールですべてのバックアップファイルとその詳細を表示するには、左側のナビゲーションで **Backups** をクリックします。

![Cdf2b3by2o6SlOxUhKXcbMrMnth](https://zdoc-images.s3.us-west-2.amazonaws.com/cdf2b3by2o6sloxuhkxcbmrmnth.png "Cdf2b3by2o6SlOxUhKXcbMrMnth")

### RESTful API を使用する\{#via-restful-api}

- すべてのバックアップファイルを表示する

    次の例では、プロジェクト ID とクラスター ID のどちらも指定していないため、現在の組織内のすべてのバックアップファイルを一覧表示します。特定のプロジェクトまたはクラスターのバックアップを表示するには、リクエストに対応するプロジェクト ID またはクラスター ID を含めます。RESTful API の詳細については、[List Backups](/reference/restful/list-backups-v2) を参照してください。

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"

    curl --request GET \
         --url "${BASE_URL}/v2/backups" \
         --header "Authorization: Bearer ${TOKEN}" \
         --header "Accept: application/json"
    ```

出力例は以下の通りです。

- バックアップファイルの詳細を表示する

    次の例では、バックアップファイルの詳細を確認します。RESTful API の詳細については、[Describe Backup](/reference/restful/describe-backup-v2) を参照してください。

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"
    export CLUSTER_ID="your-cluster-id"
    export BACKUP_ID="your-backup-id"

    curl --request GET \
         --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/${BACKUP_ID}" \
         --header "Authorization: Bearer ${TOKEN}" \
         --header "Accept: application/json"
    ```

    出力例は以下の通りです。

    ```bash
    {
      "code": 0,
      "data": {
        "clusterId": "in01-31a6b840e50b72d",
        "clusterName": "Dediacted-01",
        "projectId": "proj-b44a39b0c51cf21791a841",
        "backupId": "backup0_1e3c0988ecb7f0d",
        "backupName": "Dedicated-01_backup1",
        "backupType": "CLUSTER", // cluster/collection
        "creationMethod": "MANUAL", // auto/manual
        "status": "AVAILABLE",
        "size": 112, // unit: B
        "regionId": "aws-us-west-2",
        "expireTime": "2024-08-30T16:49:50Z",
        "collections": [
           {
               "collectionName": "medium_articles",
               "description": "Sample collection",
               "status": "LOADED" // LOADED/UNLOADED
           }
         ],
         "dbCollections": [
            {
              "dbName": "",
              "collections": [
               {
                   "collectionName": "medium_articles",
                   "description": "Sample collection",
                   "status": "LOADED" // LOADED/UNLOADED
               }
               ]
            }
         ],
        "createTime": "2024-07-30T16:49:50Z",
        "restoreNewInstancePolicies": [
                "LATEST",
                "ORIGINAL"
             ]
      }
    }
    ```

## バックアップファイルの名前を変更する\{#rename-backup-files}

現在、バックアップファイルの名前変更は Web コンソールでのみサポートされています。

次のデモでは、Zilliz Cloud Web コンソールでバックアップファイルの名前を変更する方法を示します。

<Supademo id="cmcsspyv70hpq9st8rz5ro3qa" title=""  />

<Procedures>

1. 左側のナビゲーションで **Backups** をクリックします。

1. 対象のバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。**Rename** を選択します。

1. バックアップファイルの新しい名前を入力します。

1. **Save** をクリックします。

</Procedures>

## バックアップファイルを削除する\{#delete-backup-files}

Zilliz Cloud では、バックアップの作成方法に応じて削除の扱いが異なります。

- **手動バックアップ**は、クラスターが削除された場合でも永久に保持されます。コストを削減するには、不要になったバックアップを手動で削除することをお勧めします。

- **自動バックアップ**は、保持期間が終了した場合、または関連付けられたクラスターが削除された場合に自動的に削除されます。いつでも手動で削除することもできます。

### Web コンソールを使用する\{#via-web-console-1}

次のデモでは、Zilliz Cloud Web コンソールでバックアップファイルを削除する方法を示します。

<Supademo id="cmcst9z5t0ics9st8bbvsrqkk" title=""  />

<Procedures>

1. 左側のナビゲーションで **Backups** をクリックします。

1. 対象のバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。**Delete** を選択します。

1. 操作を確認するため、バックアップファイルの名前を入力します。

1. **Delete** をクリックします。

</Procedures>

### RESTful API を使用する\{#via-restful-api-1}

次の例では、バックアップファイルを削除します。RESTful API の詳細については、[Delete Backup](/reference/restful/delete-backup-v2) を参照してください。

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"
export CLUSTER_ID="your-cluster-id"
export BACKUP_ID="your-backup-id"

curl --request DELETE \
     --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/${BACKUP_ID}" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Accept: application/json" \
     --header "Content-type: application/json"
```

出力例は以下の通りです。

```bash
{
  "code": 0,
  "data": {
    "backupId": "backup11_dbf5a40a6e5xxxx",
    "backupName": "medium_articles_backup4"
  }
}
```
