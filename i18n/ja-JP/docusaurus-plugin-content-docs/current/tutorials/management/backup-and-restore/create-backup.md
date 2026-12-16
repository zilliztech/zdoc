---
title: "バックアップを作成 | Cloud"
slug: /create-backup
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、バックアップはデータのコピーであり、データ損失やシステム障害が発生した場合に、クラスター全体または特定のコレクションを復元する際に使用できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-backup
sidebar_label: "バックアップを作成"
sidebar_position: 6
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-backup/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# バックアップを作成

Zilliz Cloud では、バックアップはデータのコピーであり、データ損失やシステム障害が発生した場合に、クラスター全体または特定のコレクションを復元する際に使用できます。


バックアップを作成すると、追加の[料金](/docs/storage-cost)が発生します。料金は、バックアップの保存先となるクラウドリージョンに基づいて計算されます。すべてのバックアップファイルは、ソースクラスターと同じクラウドリージョンに保存されます。たとえば、`AWS us-west-2` のクラスターのバックアップは、`AWS us-west-2` に保存されます。


このガイドでは、**手動でバックアップを作成する**方法を説明します。バックアップの作成を自動化するには、[自動バックアップのスケジュール設定](./schedule-automatic-backups) を参照してください。


<Admonition type="info" title="Notes">

この機能は、**Dedicated** クラスターでのみ使用できます。

</Admonition>


## 制限事項\{#limits}

- **アクセス制御**: **project admin**、**organization owner**、またはバックアップ権限を持つ **custom role** である必要があります。

- **バックアップの対象外**:

    - コレクション TTL 設定

    - デフォルトユーザー `db_admin` のパスワード（[復元](./restore-from-backup-files) 時に新しいパスワードが生成されます）

    - クラスターの動的スケーリング設定とスケジュールされたスケーリング設定

- **クラスターのシャード設定**: バックアップされますが、CU 当たりのシャード数の制限により、復元時にクラスターの CU サイズが縮小される場合は調整されることがあります。詳細は、[Zilliz Cloud の制限](./limits#shards) を参照してください。

- **バックアップジョブの制限**:

    - **1 つの手動バックアップ**のみを、同時に実行中または保留中にできます。

    - **自動バックアップ**が有効な場合:

        - 自動バックアップの進行中は、手動バックアップを開始できません。

        - 手動バックアップがすでに進行中の場合でも、自動バックアップは実行されます。

- 請求書の支払期限超過により組織が凍結された場合、バックアップは凍結から 60 日後に自動的に削除されます。

## クラスターバックアップを作成する\{#create-cluster-backup}


クラスター全体のバックアップを作成し、後でクラスター全体または選択したコレクションを復元できます。障害復旧のためにバックアップファイルを他のクラウドリージョンにコピーする必要がある場合は、バックアップの作成時にコピーポリシーを設定できます。詳細は、[他のリージョンへのコピー](./backup-to-other-regions) を参照してください。



### Web コンソールを使用する\{#via-web-console}

次のデモでは、Zilliz Cloud Web コンソールでクラスターバックアップを作成する方法を示します。

<Supademo id="cmcske0x90dpa9st802gnvbz9" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. **+ Manual Backup** をクリックします。

1. **Backup Scope** として **クラスター** を選択します。

1. バックアップする対象のクラスターを選択します。

1. **Create** をクリックします。

</Procedures>

### RESTful API を使用する\{#via-restful-api}

次の例では、クラスター `in01-xxxxxxxxxxxxxx` のバックアップを作成します。RESTful API の詳細は、[Create Backup](/reference/restful/create-backup-v2) を参照してください。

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


以下は出力例です。バックアップジョブが生成され、[プロジェクトジョブセンター](/docs/job-center) で進捗を確認できます。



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

## コレクションバックアップを作成する\{#create-collection-backup}


クラスター内の特定のコレクションまたは一部のコレクションをバックアップするには、コレクションレベルのバックアップを作成します。障害復旧のためにバックアップファイルを他のクラウドリージョンにコピーする必要がある場合は、バックアップの作成時にコピーポリシーを設定できます。詳細は、[他のリージョンへのコピー](./backup-to-other-regions) を参照してください。



### Web コンソールを使用する\{#via-web-console-1}

次のデモでは、Web コンソールでコレクションバックアップを作成する方法を示します。

<Supademo id="cmcskksub0dra9st8cy34b2vi" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. **+ Manual Backup** をクリックします。

1. **Backup Scope** として **コレクション** を選択します。

1. バックアップする対象のコレクションを選択します。

1. **Create** をクリックします。

</Procedures>

### RESTful API を使用する\{#via-restful-api-1}

次の例では、クラスター `in01-xxxxxxxxxxxxxx` 内のコレクション `medium_articles` のバックアップを作成します。RESTful API の詳細は、[Create Backup](/reference/restful/create-backup-v2) を参照してください。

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


以下は出力例です。バックアップジョブが生成され、[プロジェクトジョブセンター](/docs/job-center) で進捗を確認できます。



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

### バックアップジョブの所要時間はどのくらいですか？\{#how-long-does-a-backup-job-take}

バックアップの所要時間はデータのサイズによって異なります。目安として、700 MB のバックアップには通常約 1 秒かかります。クラスターに 1,000 を超えるコレクションが含まれている場合は、処理に少し時間がかかることがあります。

### バックアップ中に DDL（Data Definition Language）操作を実行できますか？\{#can-i-perform-ddl-data-definition-language-operations-during-a-backup}

バックアップの進行中は、コレクションの作成や削除など、主要な DDL（Data Definition Language）操作を避けることをお勧めします。これらの操作はバックアップ処理に干渉したり、結果の不整合を引き起こしたりする可能性があるためです。

### 元のクラスターを削除すると、バックアップファイルも削除されますか？\{#will-backup-files-be-deleted-if-the-original-cluster-is-dropped}

バックアップファイルの作成方法によって異なります。[自動バックアップ](./schedule-automatic-backups) はすべて、元のクラスターとともに削除されます。ただし、手動のクラスターバックアップは永続的に保持され、クラスターを削除しても削除されません。不要になった場合は、手動で削除する必要があります。


### 暗号化されたクラスターをバックアップした場合はどうなりますか？\{#what-will-happen-if-i-back-up-an-encrypted-cluster}

暗号化されたクラスターをバックアップすると、暗号化スコープ内のすべてのデータは暗号化されたままになり、**Backup File** 列の名前の横にキーアイコンが表示されます。

![TiPxbigzIo8wUQxsJ9wcOP3pnAb](https://zdoc-images.s3.us-west-2.amazonaws.com/tipxbigzio8wuqxsj9wcop3pnab.png "TiPxbigzIo8wUQxsJ9wcOP3pnAb")

暗号化されたバックアップを新しいクラスターに復元する場合、Zilliz Cloud はバックアップファイルに関連付けられた KMS キーを使用して、復元前にデータを復号します。そのため、暗号化の有無にかかわらず、バックアップを新しいクラスターに復元できます。

詳細は、[暗号化されたバックアップからの復元](./restore-from-backup-files#restore-from-an-encrypted-backup-file) を参照してください。
