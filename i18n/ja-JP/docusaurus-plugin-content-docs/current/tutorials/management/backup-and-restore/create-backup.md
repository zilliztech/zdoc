---
title: "バックアップの作成 | Cloud"
slug: /create-backup
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、バックアップはデータのコピーであり、データ損失やシステム障害が発生した場合に、クラスター全体または特定のコレクションを復元できるようにします。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-backup
sidebar_label: "バックアップの作成"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-backup/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# バックアップの作成

Zilliz Cloud では、バックアップはデータのコピーであり、データ損失やシステム障害が発生した場合に、クラスター全体または特定のコレクションを復元できるようにします。


バックアップの作成には追加の[料金](/docs/storage-cost)が発生し、料金はバックアップが保存されるクラウドリージョンに基づいて決まります。すべてのバックアップファイルは、ソースクラスターと同じクラウドリージョンに保存されます。たとえば、`AWS us-west-2` のクラスターでは、バックアップも `AWS us-west-2` に保存されます。


このガイドでは、**手動でバックアップを作成する**方法について説明します。バックアップの作成を自動化するには、[自動バックアップのスケジュール設定](./schedule-automatic-backups)を参照してください。


<Admonition type="info" title="Notes">

この機能は **Dedicated** クラスターでのみ利用できます。

</Admonition>


## 制限\{#limits}

- **アクセス制御**：**project admin**、**organization owner**、またはバックアップ権限を持つ **custom role** である必要があります。

- **バックアップから除外される項目**：

    - コレクションの TTL 設定

    - デフォルトユーザー `db_admin` のパスワード（[復元](./restore-from-backup-files)時に新しいパスワードが生成されます）

    - クラスターの動的スケーリング設定とスケジュールされたスケーリング設定

- **クラスターシャード設定**：バックアップされますが、CU あたりのシャード数の制限により、復元時にクラスターの CU サイズが縮小されると調整される場合があります。詳細については、[Zilliz Cloud の制限](./limits#shards)を参照してください。

- **バックアップジョブの制限**：

    - 同時にアクティブまたは保留中にできる**手動バックアップ**は 1 つだけです。

    - **自動バックアップ**が有効な場合：

        - 自動バックアップの実行中は、手動バックアップを開始できません。

        - 手動バックアップがすでに実行中の場合も、自動バックアップは引き続き実行されます。

- 未払いの請求書により組織が凍結されてから 60 日後に、バックアップは自動的に削除されます。

## クラスターのバックアップを作成する\{#create-cluster-backup}


クラスター全体のバックアップを作成し、後からクラスター全体または選択したコレクションを復元できます。ディザスターリカバリーのためにバックアップファイルを他のクラウドリージョンにコピーする必要がある場合は、バックアップの作成時にコピーポリシーを構成できます。詳細については、[他のリージョンへのコピー](./backup-to-other-regions)を参照してください。



### Web コンソールを使用する\{#via-web-console}

以下のデモでは、Zilliz Cloud Web コンソールでクラスターのバックアップを作成する方法を示します。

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

次の例では、クラスター `in01-xxxxxxxxxxxxxx` のバックアップを作成します。RESTful API の詳細については、[Create Backup](/reference/restful/create-backup-v2)を参照してください。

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


以下は出力例です。バックアップジョブが生成され、[プロジェクトジョブセンター](/docs/job-center)で進行状況を確認できます。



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

## コレクションのバックアップを作成する\{#create-collection-backup}


クラスター内の特定のコレクションまたはコレクションのサブセットをバックアップするには、コレクションレベルのバックアップを作成します。ディザスターリカバリーのためにバックアップファイルを他のクラウドリージョンにコピーする必要がある場合は、バックアップの作成時にコピーポリシーを構成できます。詳細については、[他のリージョンへのコピー](./backup-to-other-regions)を参照してください。



### Web コンソールを使用する\{#via-web-console-1}

以下のデモでは、Web コンソールでコレクションのバックアップを作成する方法を示します。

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

次の例では、クラスター `in01-xxxxxxxxxxxxxx` 内のコレクション `medium_articles` のバックアップを作成します。RESTful API の詳細については、[Create Backup](/reference/restful/create-backup-v2)を参照してください。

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


以下は出力例です。バックアップジョブが生成され、[プロジェクトジョブセンター](/docs/job-center)で進行状況を確認できます。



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

### バックアップジョブにはどのくらい時間がかかりますか？\{#how-long-does-a-backup-job-take}

バックアップにかかる時間は、データのサイズによって異なります。参考として、700 MB のバックアップには通常約 1 秒かかります。クラスターに 1,000 を超えるコレクションが含まれている場合、処理に少し時間がかかることがあります。

### バックアップ中に DDL（Data Definition Language）操作を実行できますか？\{#can-i-perform-ddl-data-definition-language-operations-during-a-backup}

バックアップの実行中は、コレクションの作成や削除など、主要な DDL（Data Definition Language）操作を避けることをお勧めします。これらの操作はバックアップ処理を妨げたり、一貫性のない結果につながったりする可能性があります。

### 元のクラスターが削除された場合、バックアップファイルも削除されますか？\{#will-backup-files-be-deleted-if-the-original-cluster-is-dropped}

これは、バックアップファイルの作成方法によって異なります。[自動バックアップ](./schedule-automatic-backups)はすべて、元のクラスターとともに削除されます。ただし、手動のクラスターバックアップは永続的に保持され、クラスターを削除しても削除されません。不要になった場合は、手動で削除する必要があります。


### 暗号化されたクラスターをバックアップするとどうなりますか？\{#what-will-happen-if-i-back-up-an-encrypted-cluster}

暗号化されたクラスターをバックアップすると、暗号化スコープ内のすべてのデータは暗号化されたままになり、**Backup File** 列の名前の横に鍵のアイコンが表示されます。

![TiPxbigzIo8wUQxsJ9wcOP3pnAb](https://zdoc-images.s3.us-west-2.amazonaws.com/tipxbigzio8wuqxsj9wcop3pnab.png "TiPxbigzIo8wUQxsJ9wcOP3pnAb")

暗号化されたバックアップを新規クラスターに復元すると、Zilliz Cloud は復元前に、バックアップファイルに関連付けられた KMS キーを使用してデータを復号します。そのため、バックアップは暗号化の有無にかかわらず新規クラスターに復元できます。

詳細については、[暗号化されたバックアップからの復元](./restore-from-backup-files#restore-from-an-encrypted-backup-file)を参照してください。
