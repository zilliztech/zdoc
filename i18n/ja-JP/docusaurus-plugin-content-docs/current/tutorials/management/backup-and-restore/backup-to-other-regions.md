---
title: "クロスリージョンバックアップ | Cloud"
slug: /backup-to-other-regions
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud のクロスリージョンバックアップでは、バックアップを複数のクラウドリージョンにコピーすることでデータ保護を強化します。リージョン障害に対する保護を提供し、局所的な障害によるリスクを最小限に抑えることで、災害復旧、事業継続、高可用性をサポートします。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-backup-to-other-regions
sidebar_label: "クロスリージョンバックアップ"
sidebar_position: 83
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/backup-to-other-regions/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# クロスリージョンバックアップ

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は Business Critical（SaaS）でのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、すべての AWS リージョンおよびすべての Google Cloud リージョンで利用できます。Microsoft Azure では利用できません。

</FeatureNote>

Zilliz Cloud のクロスリージョンバックアップは、バックアップを複数のクラウドリージョンにコピーすることでデータ保護を強化します。リージョン障害に対する保護を提供し、局所的な障害によるリスクを最小限に抑えることで、災害復旧、事業継続、高可用性をサポートします。

このガイドでは、Zilliz Cloud でクロスリージョンバックアップを使用する方法を説明します。

## 制限事項\{#limits}

- **アクセス制御**: **project admin**、**organization owner**、またはバックアップ権限を持つ **custom role** である必要があります。

- **バックアップから除外される項目**:

    - コレクション TTL 設定

    - デフォルトユーザー `db_admin` のパスワード（新しいパスワードは[復元](./restore-from-backup-files)時に生成されます）

    - クラスターの動的スケーリング設定およびスケジュールされたスケーリング設定

- **クラスターのシャード設定**: バックアップされますが、シャードあたりの CU 制限によりクラスターの CU サイズが縮小された場合は、復元時に調整される場合があります。詳細は、[Zilliz Cloud の制限事項](./limits#shards) を参照してください。

- **バックアップジョブの制限**: クロスリージョンバックアップのコピージョブは、元のバックアップジョブが完了した後に開始されます。

## 手順\{#procedures}

[バックアップを手動で作成する](./create-backup) とき、または [自動バックアップをスケジュールする](./schedule-automatic-backups) ときに、クロスリージョンバックアップを有効にできます。

- **手動バックアップ：** 手動作成時にクロスリージョンバックアップを選択した場合、コピーされたすべてのバックアップは永続的に保持されます。

- **スケジュール済みバックアップ：** スケジュールされたバックアップでクロスリージョンバックアップを選択する場合、各リージョンでコピーされたバックアップファイルの保持期間を設定する必要があります。

<Admonition type="info" title="Notes">

- リージョンは、元のリージョンと同じクラウドプロバイダー内でのみ選択できます。

</Admonition>

次のデモでは、バックアップを手動で作成するときにクロスリージョンバックアップを使用する方法を示します。自動バックアップをスケジュールする際にクロスリージョンバックアップを使用する方法の詳細については、[自動バックアップのスケジュール](./schedule-automatic-backups) を参照してください。

<Supademo id="cmgkg6um62deokrn973s89qfx" title=""  />

<Procedures>

1. 対象のクラスターに移動します。

1. **Backups** タブに切り替えます。

1. **+ Manual Backup** をクリックします。

1. **+ Region** をクリックします。

1. 希望するリージョンを選択し、バックアップの保持期間を設定します。

1. **Create** をクリックします。

</Procedures>

また、Zilliz Cloud RESTful API を使用して、対象クラスターと同じリージョンで作成されたバックアップのクロスリージョンコピーを、次のように手動で作成することもできます。

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"
export CLUSTER_ID="inxx-xxxxxxxxxxxxxxx"

curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "backupType": "COLLECTION",
    "dbCollections": [
        {
            "dbName": "my_database",
            "collectionNames": [
                "collection_1",
                "collection_2"
            ]
        }
    ],
    "crossRegionCopies": [
        {
            "regionId": "aws-us-west-2"
        },
        {
            "regionId": "aws-us-east-1"
        }
    ]
}'
```

出力は以下の通りです。

```json
{
    "code": 0,
    "data": {
        "backupId": "backupx_xxxxxxxxxxxxxxx",
        "backupName": "Dedicated_01",
        "jobId": "job-xxxxxxxxxxxxxxxxxxxxxx"
    }
}
```

[Jobs](/docs/job-center) リストでは、まず元のバックアップジョブが表示されます。このジョブが完了すると、選択した各リージョンにバックアップファイルをコピーする追加のジョブが表示され、リージョンごとに 1 件のレコードが作成されます。

## 課金への影響\{#billing-implications}

クロスリージョンバックアップを選択すると、次の 2 種類の料金が発生する場合があります：

- **ストレージコスト：** コピーされたバックアップファイルが保存されるリージョンに基づきます。ストレージコストの計算方法については、[ストレージコスト](/docs/storage-cost) を参照してください。

- **データ転送コスト：** ソースリージョンとターゲットリージョン間のトラフィックに基づきます。ストレージコストの計算方法については、[データ転送コスト](/docs/data-transfer-cost) を参照してください。

詳細な料金については、[料金ガイド](https://zilliz.com/pricing/pricing-guide) を参照してください。

### 例\{#example}

クラスターが **GCP us-west1（オレゴン）** にデプロイされており、このクラスターのバックアップファイルを、**GCP us-east4（米国バージニア州）** と **GCP europe-west3（フランクフルト）** の 2 つの異なるリージョンにコピーする必要があるとします：

- **元のバックアップファイルサイズ**: 20 GB

- **コピーされたバックアップの保持期間**: 1 か月

- **単価**:

    - GCP のバックアップストレージの単価は **&#36;0.02/GB per month** です。

    - GCP us-west1（オレゴン）から GCP us-central1（アイオワ）へのデータ転送には、同一大陸内のクロスリージョン料金が適用されます: **&#36;0.02/GB**.

    - GCP us-west1（オレゴン）から GCP europe-west3（フランクフルト）へのデータ転送には、異なる大陸間のクロスリージョン料金が適用されます: **&#36;0.08/GB**.

コスト計算は以下の通りです。

- <strong>ストレージコスト：</strong> `20 GB × $0.02/GB per month × 1 month × 2 copies = $0.80`

- **データ転送コスト：** `(20 GB × $0.02/GB) + (20 GB × $0.08/GB) = $2.00`

- **合計コスト：** `$0.80 (storage) + $2.00 (data transfer) = $2.80`

## FAQ\{#faq}

**クロスリージョンバックアップを使用できないのはなぜですか？**

クロスリージョンバックアップを使用するには、次の条件を満たしていることを確認してください：

- **プロジェクトが Business Critical プランであること。**

- **プロジェクトがマルチリージョンプロジェクトとして構成されていること。** バックアップ先として使用するすべてのリージョンをプロジェクトに追加してください。

プロジェクトプランのアップグレードとリージョンの追加に関する手順については、[プロジェクトの管理](/docs/manage-projects) を参照してください。
