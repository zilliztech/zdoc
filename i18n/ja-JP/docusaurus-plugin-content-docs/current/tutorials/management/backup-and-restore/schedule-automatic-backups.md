---
title: "自動バックアップのスケジュール | Cloud"
slug: /schedule-automatic-backups
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、クラスターの自動バックアップを有効にして、予期しない問題が発生した場合のデータ復旧を支援できます。自動バックアップはクラスター全体に適用されます。個々のコレクションの自動バックアップはサポートされていません。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-schedule-automatic-backups
sidebar_label: "自動バックアップのスケジュール"
sidebar_position: 41
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/schedule-automatic-backups/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 自動バックアップのスケジュール

Zilliz Cloud では、クラスターの**自動バックアップ**を有効にすることで、予期しない問題が発生した場合のデータ復旧を支援できます。自動バックアップは**クラスター全体**に適用されます。個々のコレクションの自動バックアップはサポートされていません。

バックアップを作成すると、追加の [料金](/docs/storage-cost) が発生します。料金は、バックアップが保存されるクラウドリージョンに基づいて決まります。すべてのバックアップファイルは、ソースクラスターと同じクラウドリージョンに保存されます。たとえば、`AWS us-west-2` のクラスターのバックアップは、`AWS us-west-2` に保存されます。

<NextChannel action="include">

Milvus 3.0.x を実行しているクラスターでは、自動バックアップにビルド済みのインデックスファイルが含まれます。これらのファイルは除外できません。そのため、複数のバックアップを保持すると、バックアップストレージのコストが増加する可能性があります。

</NextChannel>

このガイドでは、Zilliz Cloud で自動バックアップをスケジュールする方法を説明します。オンデマンドバックアップを作成するには、[バックアップの作成](./create-backup) を参照してください。

<Admonition type="info" title="Notes">

この機能は、**Dedicated** クラスターでのみ利用できます。

</Admonition>

## 制限\{#limits}

- **アクセス制御**: **Project Admin**、**Organization Owner** の権限、またはバックアップ権限を持つ**カスタムロール**が必要です。

- **バックアップの対象外**:

    - コレクションの TTL 設定

    - デフォルトユーザー `db_admin` のパスワード（[リストア](./restore-from-backup-files) 時に新しいパスワードが生成されます）

    - クラスターの動的スケーリングおよびスケジュールされたスケーリングの設定

- **クラスターのシャード設定**: バックアップの対象ですが、CU あたりのシャード数の上限により、リストア時にクラスターの CU サイズが縮小されると調整される場合があります。詳細については、[Zilliz Cloud の制限](./limits#shards) を参照してください。

- **バックアップジョブの制限**:

    - 自動バックアップの実行中は、手動バックアップを開始できません。

    - 手動バックアップがすでに実行中でも、自動バックアップは引き続き実行されます。

- バックアップは、組織が凍結されてから 60 日後に自動的に削除されます。

## 自動バックアップを有効にする\{#enable-automatic-backup}

自動バックアップ設定はクラスター固有で、**デフォルトでは無効**になっています。バックアップにはストレージコストがかかるため、Zilliz Cloud がバックアップを作成するタイミングと方法を制御できます。自動バックアップを有効にすると、Zilliz Cloud は直ちに初回バックアップを生成し、その後は指定したスケジュールに基づいて定期的なバックアップを生成します。

ディザスタリカバリのためにバックアップファイルを他のクラウドリージョンにコピーする必要がある場合は、自動バックアップを有効にするときにコピーポリシーを構成できます。詳細については、[他のリージョンへのコピー](./backup-to-other-regions) を参照してください。

### Web コンソールから\{#via-web-console}

次のデモでは、自動バックアップを有効にして構成する方法を示します。

<Supademo id="cmcsqvpfk0gns9st8bd3faaje" title=""  />

<Procedures>

1. 対象のクラスターに移動します。

1. **Backups** タブをクリックします。

1. **Backup Policy** カードのスイッチをオンにします。

1. バックアップスケジュールを構成します。

    - **Timezone**: スケジュールされたバックアップイベントをトリガーするために使用するタイムゾーンです。

    - **Schedule**: スケジュールを定義するには、次のいずれかのモードを選択します。

        - **Basic**: 頻度（毎週または毎月）を選択し、日付と時刻を選択します。

        - **Advanced**: Cron 式を入力してスケジュールを定義します。詳細については、[Cron 式を理解する](./cron-expression) を参照してください。

1. （任意）[クロスリージョンバックアップ](./backup-to-other-regions) 機能を有効にすることもできます。

1. **Save** をクリックします。

</Procedures>

### RESTful API から\{#via-restful-api}

次の例では、クラスターの自動バックアップを有効にします。RESTful API の詳細については、[Set Backup Policy](/reference/restful/set-backup-policy-v2) を参照してください。

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"
export CLUSTER_ID="inxx-xxxxxxxxxxxxxxx"

curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/policy" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "frequency": "1,2,3,5",
    "startTime": "02:00-04:00",
    "retentionDays": 7,
    "enabled": true
}'
```

上記のポリシーを使用して作成されたすべてのバックアップのクロスリージョンコピーも作成するには、次のようにします。

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/policy" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "frequency": "1,2,3,5",
    "startTime": "02:00-04:00",
    "retentionDays": 7,
    "enabled": true,
    "crossRegionPolicies": [
        {
            "regionId": "aws-us-west-2",
            "retentionDays": 7,
            "region": "us-west-2"
        },
        {
            "regionId": "aws-us-east-1",
            "retentionDays": 7,
            "region": "us-east-1"
        }
    ]
}'
```

出力例は次のとおりです。自動バックアップを有効にすると、バックアップジョブが直ちに生成されます。[プロジェクトのジョブセンター](/docs/job-center) で進捗を確認できます。

```bash
{
    "code": 0,
    "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "status": "ENABLED"
    }
}
```

## バックアップスケジュールを確認する\{#check-backup-schedule}

自動バックアップが有効になっている場合は、そのスケジュールを確認できます。

### Web コンソールから\{#via-web-console-1}

次のデモでは、Zilliz Cloud の Web コンソールで自動バックアップスケジュールを確認する方法を示します。

<Supademo id="cmcsr43kx02umxk0ih3i31jaq" title=""  />

<Procedures>

1. 対象のクラスターに移動します。

1. **Backups** タブに切り替えます。

1. 自動バックアップポリシーの詳細を確認できます。必要に応じて編集することもできます。

</Procedures>

### RESTful API から\{#via-restful-api-1}

次の例では、クラスターの自動バックアップポリシーを確認します。RESTful API の詳細については、[Get Backup Policy](/reference/restful/get-backup-policy-v2) を参照してください。

```bash
curl --request GET \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/policy" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json"
```

出力例は次のとおりです。

```bash
{
    "code": 0,
    "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "status": "ENABLED",
        "startTime": "02:00-04:00",
        "frequency": "1,2,3,5",
        "retentionDays": 7,
        "crossRegionPolicies": [
            {
                "regionId": "aws-us-west-2",
                "retentionDays": 7,
                "region": "us-west-2"
            },
            {
                "regionId": "aws-us-east-1",
                "retentionDays": 7,
                "region": "us-east-1"
            }
        ]
    }
}
```

## 自動バックアップを無効にする\{#disable-automatic-backup}

クラスターの自動バックアップを無効にすることもできます。

### Web コンソールから\{#via-web-console-2}

次のデモでは、Zilliz Cloud の Web コンソールで自動バックアップスケジュールを確認する方法を示します。

<Supademo id="cmcsr7chx0gu29st8s0obm37l" title=""  />

<Procedures>

1. 対象のクラスターに移動します。

1. **Backups** タブに切り替えます。

1. **Backup Policy** カードの **Edit** をクリックします。

1. スイッチをオフにして、**Save** をクリックします。

</Procedures>

### RESTful API から\{#via-restful-api-2}

次の例では、クラスターの自動バックアップを無効にします。RESTful API の詳細については、[Set Backup Policy](/reference/restful/set-backup-policy-v2) を参照してください。

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/policy" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "enabled": false
}'
```

出力例は次のとおりです。

```bash
{
    "code": 0,
    "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "status": "DISABLED"
    }
}
```

## よくある質問\{#faqs}

**バックアップジョブにはどのくらいの時間がかかりますか？**
バックアップの所要時間はデータのサイズによって異なります。目安として、700 MB のバックアップには通常約 1 秒かかります。クラスターに 1,000 を超えるコレクションが含まれている場合、処理に少し時間がかかることがあります。

**バックアップ中に DDL（データ定義言語）操作を実行できますか？**
バックアップの実行中は、コレクションの作成や削除などの主要な DDL（データ定義言語）操作を避けることをお勧めします。これらの操作はバックアップ処理に干渉したり、結果の不整合を引き起こしたりする可能性があるためです。

**自動バックアップファイルの保持期間はどのくらいですか？**

自動バックアップのデフォルトの保持期間は 7 日間で、最大 30 日間まで調整できます。

**元のクラスターを削除すると、バックアップファイルも削除されますか？**

これはバックアップファイルの作成方法によって異なります。すべての自動バックアップは、元のクラスターとともに削除されます。ただし、[手動のクラスターバックアップ](./create-backup) は永続的に保持され、クラスターを削除しても削除されません。不要になった場合は手動で削除する必要があります。
