---
title: "バックアップの作成 | BYOC"
slug: /create-backup
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、バックアップとは、データ損失やシステム障害が発生した際にクラスター全体または特定のコレクションを復元できるようにするデータのコピーです。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-create-backup
sidebar_label: "バックアップの作成"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-backup/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# バックアップの作成

Zilliz Cloud では、バックアップとは、データ損失やシステム障害が発生した際にクラスター全体または特定のコレクションを復元できるようにするデータのコピーです。


このガイドでは、**バックアップを手動で作成する方法**について説明します。バックアップの作成を自動化する場合は、[自動バックアップのスケジュール](./schedule-automatic-backups) を参照してください。


## 制限事項\{#limits}

- **アクセス制御**: **Project Admin**、**Organization Owner**、またはバックアップ権限を持つ**カスタムロール**である必要があります。

- **バックアップの対象外**:

    - コレクションの TTL 設定

    - デフォルトユーザー `db_admin` のパスワード（[復元](./restore-from-backup-files) 時に新しいパスワードが生成されます）

    - クラスターの動的スケーリングおよびスケジュールされたスケーリングの設定

- **クラスターのシャード設定**: バックアップの対象にはなりますが、クラスターの CU サイズが縮小された場合は、CU あたりのシャード数の制限により、復元時に調整されることがあります。詳細については、[Zilliz Cloud Limits](./limits#shards) を参照してください。

- **バックアップジョブの制限**:

    - 同時にアクティブまたは保留状態にできる**手動バックアップは 1 つだけ**です。

    - **自動バックアップ**が有効な場合:

        - 自動バックアップの実行中は、手動バックアップを開始できません。

        - 手動バックアップがすでに実行中でも、自動バックアップは引き続き実行されます。

- 組織が請求書の未払いにより凍結された場合、バックアップは凍結から 60 日後に自動的に削除されます。

## クラスターバックアップの作成\{#create-cluster-backup}



クラスター全体のバックアップを作成し、後からクラスター全体または選択したコレクションを復元できます。


### Web コンソールを使用する場合\{#via-web-console}

以下のデモでは、Zilliz Cloud Web コンソールでクラスターバックアップを作成する方法を説明します。

<Supademo id="cmcske0x90dpa9st802gnvbz9" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. **+ Manual Backup** をクリックします。

1. **Backup Scope** として **クラスター** を選択します。

1. バックアップする対象のクラスターを選択します。

1. **Create** をクリックします。

</Procedures>

### RESTful API を使用する場合\{#via-restful-api}

次の例では、クラスター `in01-xxxxxxxxxxxxxx` のバックアップを作成します。RESTful API の詳細については、[Create Backup](/reference/restful/create-backup-v2) を参照してください。

```bash
export API_KEY="YOUR_API_KEY"
export BASE_URL="https://api.cloud.zilliz.com"
export CLUSTER_ID="your-cluster-id"

curl --request POST \
     --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Content-Type: application/json" \
     --data-raw '{
            "backupType": "CLUSTER"
      }'
```



以下は出力例です。バックアップジョブが生成され、進捗状況は[プロジェクトのジョブセンター](/docs/byoc/job-center) で確認できます。


```bash
{
  "code": 0,
  "data": {
    "backupId": "backup0_c7b18539b97xxxx",
    "backupName": "Dedicated-01_backup2",
    "jobId": "job-031a8e3587ba7zqkadxxxx"
  }
}
```

## コレクションバックアップの作成\{#create-collection-backup}



クラスター内の特定のコレクションまたは一部のコレクションをバックアップするには、コレクションレベルのバックアップを作成します。


### Web コンソールを使用する場合\{#via-web-console-1}

以下のデモでは、Web コンソールでコレクションバックアップを作成する方法を説明します。

<Supademo id="cmcskksub0dra9st8cy34b2vi" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. **+ Manual Backup** をクリックします。

1. **Backup Scope** として **コレクション** を選択します。

1. バックアップする対象のコレクションを選択します。

1. **Create** をクリックします。

</Procedures>

### RESTful API を使用する場合\{#via-restful-api-1}

次の例では、クラスター `in01-xxxxxxxxxxxxxx` 内のコレクション `medium_articles` のバックアップを作成します。RESTful API の詳細については、[Create Backup](/reference/restful/create-backup-v2) を参照してください。

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
--header "Authorization: Bearer ${API_KEY}" \
--header "Content-Type: application/json" \
-d '{
    "backupType": "COLLECTION",
    "dbCollections": [
        {
            "collectionNames": [
                "medium_articles"
            ]
        }
    ]
}'
```



以下は出力例です。バックアップジョブが生成され、進捗状況は[プロジェクトのジョブセンター](/docs/byoc/job-center) で確認できます。


```bash
{
  "code": 0,
  "data": {
    "backupId": "backup0_c7b18539b97xxxx",
    "backupName": "Dedicated-01_backup2",
    "jobId": "job-031a8e3587ba7zqkadxxxx"
  }
}
```

## よくある質問\{#faqs}

### バックアップジョブにはどのくらいの時間がかかりますか？\{#how-long-does-a-backup-job-take}

バックアップの所要時間はデータのサイズによって異なります。目安として、700 MB のバックアップには通常約 1 秒かかります。クラスターに 1,000 を超えるコレクションが含まれている場合、処理に少し時間がかかることがあります。

### バックアップ中に DDL（データ定義言語）操作を実行できますか？\{#can-i-perform-ddl-data-definition-language-operations-during-a-backup}

バックアップの実行中は、コレクションの作成や削除など、主要な DDL（データ定義言語）操作を避けることをお勧めします。これらの操作はバックアップ処理に影響を及ぼしたり、結果に不整合を生じさせたりする可能性があるためです。

### 元のクラスターが削除された場合、バックアップファイルも削除されますか？\{#will-backup-files-be-deleted-if-the-original-cluster-is-dropped}

これはバックアップファイルの作成方法によって異なります。[自動バックアップ](./schedule-automatic-backups) はすべて元のクラスターとともに削除されます。ただし、手動で作成したクラスターバックアップは永続的に保持され、クラスターが削除されても削除されることはありません。不要になった場合は、手動で削除する必要があります。

