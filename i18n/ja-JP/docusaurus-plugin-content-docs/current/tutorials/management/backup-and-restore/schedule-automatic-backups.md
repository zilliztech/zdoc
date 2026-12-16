---
title: "自動バックアップをスケジュールする | Cloud"
slug: /schedule-automatic-backups
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、クラスターの自動バックアップを有効にできます。これにより、予期しない問題が発生した場合でもデータを復旧できるよう支援します。自動バックアップはクラスター全体に適用され、個々のコレクションの自動バックアップはサポートされていません。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-schedule-automatic-backups
sidebar_label: "自動バックアップをスケジュールする"
sidebar_position: 41
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/schedule-automatic-backups/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 自動バックアップをスケジュールする

Zilliz Cloud では、クラスターの **自動バックアップ** を有効にできます。これにより、予期しない問題が発生した場合でもデータを復旧できるよう支援します。自動バックアップは **クラスター全体** に適用され、個々のコレクションの自動バックアップはサポートされていません。


バックアップの作成には追加の[料金](/docs/storage-cost)がかかり、料金はバックアップの保存先のクラウドリージョンに基づいて決まります。すべてのバックアップファイルは、ソースクラスターと同じクラウドリージョンに保存されます。たとえば、`AWS us-west-2` のクラスターでは、バックアップは `AWS us-west-2` に保存されます。


このガイドでは、Zilliz Cloud で自動バックアップをスケジュールする方法を説明します。オンデマンドバックアップを作成するには、[バックアップを作成](./create-backup) を参照してください。


<Admonition type="info" title="Notes">

この機能は **Dedicated** クラスターでのみ使用できます。

</Admonition>


## 制限事項\{#limits}

- **アクセス制御**: **Project Admin**、**Organization Owner** であるか、バックアップ権限を持つ **Custom Role** を付与されている必要があります。

- **バックアップから除外**:

    - コレクションの TTL 設定

    - デフォルトユーザー `db_admin` のパスワード（[リストア](./restore-from-backup-files) 時に新しいパスワードが生成されます）

    - クラスターの動的スケーリングおよびスケジュールされたスケーリングの設定

- **クラスターのシャード設定**: バックアップされますが、CU あたりのシャード数の制限により、リストア時にクラスターの CU サイズが縮小されると調整される場合があります。詳細については、[Zilliz Cloud の制限](./limits#shards) を参照してください。

- **バックアップジョブの制限**:

    - 自動バックアップの進行中は、手動バックアップを開始できません。

    - 手動バックアップがすでに進行中であっても、自動バックアップは引き続き実行されます。

- バックアップは、組織が凍結されてから 60 日後に自動的に削除されます。

## 自動バックアップを有効にする\{#enable-automatic-backup}

自動バックアップ設定はクラスター固有であり、**デフォルトでは無効**です。バックアップにはストレージコストがかかるため、Zilliz Cloud がバックアップを作成するタイミングと方法を制御できます。自動バックアップを有効にすると、Zilliz Cloud は直ちに初回バックアップを生成し、その後は指定したスケジュールに従って定期的にバックアップを生成します。


災害復旧のためにバックアップファイルを他のクラウドリージョンにコピーする必要がある場合は、自動バックアップを有効にする際にコピーポリシーを構成できます。詳細については、[他のリージョンへのコピー](./backup-to-other-regions) を参照してください。


### Web コンソールを使用する\{#via-web-console}

次のデモでは、自動バックアップを有効にして構成する方法を示します：

<Supademo id="cmcsqvpfk0gns9st8bd3faaje" title=""  />


<Procedures>

1. 対象のクラスターに移動します。

1. **Backups** タブをクリックします。

1. **Backup Policy** カードのスイッチをオンにします。

1. バックアップスケジュールを構成します。

    - **Timezone**: スケジュールされたバックアップイベントを実行するために使用するタイムゾーンです。

    - **Schedule**: スケジュールを定義するには、次のいずれかのモードを選択します：

        - **Basic**: 頻度（週単位または月単位）を選択し、曜日または日付と時刻を選択します。

        - **Advanced**: Cron 式を入力してスケジュールを定義します。詳細については、[Cron 式について](./cron-expression) を参照してください。

1. （任意）[リージョン間バックアップ](./backup-to-other-regions) 機能を有効にできます。

1. **Save** をクリックします。

</Procedures>



### RESTful API を使用する\{#via-restful-api}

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


上記のポリシーを使用して作成されたバックアップのリージョン間コピーも作成するには、次のようにします：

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


出力例は次のとおりです。自動バックアップを有効にすると、バックアップジョブが直ちに生成されます。進捗状況は[プロジェクトのジョブセンター](/docs/job-center)で確認できます。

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

自動バックアップを有効にすると、そのスケジュールを確認できます。

### Web コンソールを使用する\{#via-web-console-1}

次のデモでは、Zilliz Cloud の Web コンソールで自動バックアップのスケジュールを確認する方法を示します。

<Supademo id="cmcsr43kx02umxk0ih3i31jaq" title=""  />

<Procedures>

1. 対象のクラスターに移動します。

1. **Backups** タブに切り替えます。

1. 自動バックアップポリシーの詳細を確認でき、必要に応じて編集できます。

</Procedures>

### RESTful API を使用する\{#via-restful-api-1}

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

### Web コンソールを使用する\{#via-web-console-2}

次のデモでは、Zilliz Cloud の Web コンソールで自動バックアップのスケジュールを確認する方法を示します。

<Supademo id="cmcsr7chx0gu29st8s0obm37l" title=""  />

<Procedures>

1. 対象のクラスターに移動します。

1. **Backups** タブに切り替えます。

1. **Backup Policy** カードの **Edit** をクリックします。

1. スイッチをオフにし、**Save** をクリックします。

</Procedures>

### RESTful API を使用する\{#via-restful-api-2}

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
バックアップの所要時間はデータサイズによって異なります。目安として、700 MB のバックアップには通常約 1 秒かかります。クラスターに 1,000 を超えるコレクションが含まれている場合、処理に少し時間がかかる場合があります。

**バックアップ中に DDL（Data Definition Language）操作を実行できますか？**
バックアップの実行中は、コレクションの作成や削除など、主要な DDL（Data Definition Language）操作を避けることをお勧めします。これらの操作はバックアップ処理に影響を与えたり、一貫性のない結果を招いたりする可能性があるためです。

**自動バックアップファイルの保持期間はどのくらいですか？**

自動バックアップのデフォルトの保持期間は 7 日間で、最大 30 日間まで調整できます。

**元のクラスターが削除された場合、バックアップファイルは削除されますか？**

バックアップファイルの作成方法によって異なります。すべての自動バックアップは、元のクラスターとともに削除されます。ただし、[手動クラスターバックアップ](./create-backup) は永続的に保持され、クラスターの削除時に削除されません。不要になった場合は手動で削除する必要があります。
