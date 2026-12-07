---
title: "バックアップファイルからのリストア | BYOC"
slug: /restore-from-backup-files
sidebar_label: "バックアップファイルからのリストア"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud のリストア機能では、偶発的な損失、破損、システム障害が発生した場合にバックアップファイルからデータを復元できるため、ビジネスの継続性を確保できます。インシデントからの復旧、意図しない変更の取り消し、テスト用のクラスターの複製を最小限の中断で行うための信頼性の高い方法です。 | BYOC"
type: origin
token: Dd6jwYIGiiz6HWkEPJqcpMA3n6g
sidebar_position: 4
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Supademo from '@site/src/components/Supademo';

import Procedures from '@site/src/components/Procedures';

# バックアップファイルからのリストア

Zilliz Cloud のリストア機能では、偶発的な損失、破損、システム障害が発生した場合にバックアップファイルからデータを復元できるため、ビジネスの継続性を確保できます。インシデントからの復旧、意図しない変更の取り消し、テスト用のクラスターの複製を最小限の中断で行うための信頼性の高い方法です。

このガイドでは、バックアップファイルからクラスター全体またはクラスターの一部をリストアする方法について説明します。

## 制限事項\{#limits}

- **アクセス制御**: プロジェクト管理者、組織のオーナー、またはバックアップ権限を持つカスタムロールである必要があります。

## クラスター全体をリストアする\{#restore-a-full-cluster}

すべてのデータベースとコレクションを含むクラスター全体を、**新しい**クラスターにリストアできます。これは、テストまたは復旧用に環境を複製する場合に便利です。クラスター全体をリストアするには、バックアップファイルがクラスターバックアップである必要があります。

リストア時には、次の項目も設定できます。

- RBAC 設定を含めるかどうかを選択します。

- リストア後の新しいクラスターの Milvus バージョンを選択します。

    - 使用可能なオプションは、バックアップ、ソースクラスターのリージョン、バックアップと機能の互換性によって異なります。オプションには、安定版（GA）バージョン、パブリックプレビューバージョン、またはバックアップに記録された元のバージョンが含まれる場合があります。

    - 元のバージョンは、バックアップがサポートされているリストア期間内にあり、互換性要件を満たしている場合にのみ使用できます。

- CMEK を使用した保存時の暗号化を有効にするかどうかを選択します。詳細は、[Customer-Managed Encryption Keys](./cmek) を参照してください。

リストア後、`db_admin` ユーザー用に**新しいパスワード**が生成されます。このパスワードを使用して、リストアされたクラスターに接続します。

### Web コンソールを使用する\{#via-web-console}

次のデモでは、Zilliz Cloud Web コンソールでクラスター全体をリストアする方法を示します。

<Supademo id="cmcsruzjd0gyo9st8kcjye30i" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. リストアするクラスターバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。

1. **Restore** をクリックし、**Full クラスター** を選択します。

1. リストアされたクラスターの Milvus バージョンなどの設定を構成し、**Restore** をクリックします。使用可能なバージョンは、バックアップと互換性要件によって異なります。

</Procedures>

### RESTful API を使用する\{#via-restful-api}

次の例では、既存のバックアップファイルから、`Dedicated-01-backup` という名前の新しいクラスターにクラスター全体をリストアします。RESTful API の詳細は、[Restore Cluster Backup](/reference/restful/restore-cluster-backup-v2) を参照してください。

```bash
export API_KEY="YOUR_API_KEY"
export BASE_URL="https://api.cloud.zilliz.com"
export CLUSTER_ID="your-cluster-id"
export BACKUP_ID="your-backup-id"

curl --request POST \
     --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/${BACKUP_ID}/restoreCluster" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-type: application/json" \
     --data-raw '{
        "projectId": "proj-20e13e974c7d659a83xxxx",
        "clusterName": "Dedicated-01-backup",
        "cuSize": 1,
        "collectionStatus": "KEEP",
        "restoreVersionPolicy": "ORIGINAL"
      }'
```

次の表では、パラメーターについて説明します。

<table>
   <tr>
     <th><p><strong>パラメーター</strong></p></th>
     <th><p><strong>説明</strong></p></th>
   </tr>
   <tr>
     <td><p><code>projectId</code></p></td>
     <td><p>リストアされたクラスターを作成する対象プロジェクトの ID です。</p></td>
   </tr>
   <tr>
     <td><p><code>clusterName</code></p></td>
     <td><p>リストアされたクラスターの名前です。</p></td>
   </tr>
   <tr>
     <td><p><code>cuSize</code></p></td>
     <td><p>リストアされたクラスターの Query CU サイズです。</p></td>
   </tr>
   <tr>
     <td><p><code>collectionStatus</code></p></td>
     <td><p>リストア後にコレクションのロード状態を維持するかどうかです。使用可能なオプションは次のとおりです。</p><ul><li><p><code>KEEP</code>: 元のコレクションステータスを維持します。</p></li><li><p><code>RELEASE</code>: すべてのコレクションをリリースします。</p></li></ul></td>
   </tr>
   <tr>
     <td><p><code>restoreVersionPolicy</code></p></td>
     <td><p>リストアされたクラスターの互換性のある Milvus バージョンです。使用可能なオプションは次のとおりです。</p><ul><li><p><code>ORIGINAL</code>: クラスターを元の互換性のある Milvus バージョンにリストアします。</p></li><li><p><code>LATEST</code>: クラスターを利用可能な最新の GA Milvus バージョンにリストアします。</p></li></ul><p><code>version</code> とは相互に排他的です。特定の Milvus バージョンを選択するには、後述の <a href="./restore-from-backup-files#restore-with-a-specific-milvus-version">特定の Milvus バージョンでリストアする</a> を参照してください。</p></td>
   </tr>
</table>

以下は出力例です。リストアジョブが生成され、[プロジェクトのジョブセンター](./job-center) で進行状況を確認できます。

```bash
{
  "code": 0,
  "data": {
    "clusterId": "inxx-xxxxxxxxxxxxxxx",
    "username": "db_admin",
    "password": "xxxxxxxxx",
    "jobId": "job-xxxxxxxxxxxxxx"
  }
}
```

#### 特定の Milvus バージョンでリストアする\{#restore-with-a-specific-milvus-version}

特定の Milvus バージョンでクラスターをリストアするには、まずバックアップで使用可能なバージョンオプションを取得します。

```bash
curl --request GET \
     --url "${BASE_URL}/v2/clusters/versions?backupId=${BACKUP_ID}" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json"
```

返された `versions` リストからオプションを選択し、リストアリクエストに `version` オブジェクトとして含めます。たとえば、レスポンスに次のオプションが含まれている場合:

```json
{
  "milvusVersion": "2.6.x",
  "channel": "ORIGIN"
}
```

前述のリストアリクエストの `restoreVersionPolicy` を次のように置き換えます。

```bash
"version": {
  "milvusVersion": "2.6.x",
  "channel": "ORIGIN"
}
```

`ORIGIN` チャネルは、バックアップに記録された正確な Milvus バージョンにリストアします。その他の使用可能なチャネルには `GA` と `PUBLIC_PREVIEW` があります。リストアするバックアップで返されたオプションのみを使用してください。

<Admonition type="info" title="Notes">

- `version` と `restoreVersionPolicy` は相互に排他的です。同じリクエストに両方を含めないでください。

- `version` を省略すると、既存のリストアポリシーが適用されます。

- リストアされたクラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細は、[SDK Compatibility](/docs/install-sdks#sdk-compatibility) を参照してください。

</Admonition>

## 部分クラスターをリストアする\{#restore-a-partial-cluster}

特定のデータベースとコレクションのみを**既存のクラスター**にリストアすることもできます。

### Web コンソールを使用する\{#via-web-console}

次のデモでは、Zilliz Cloud Web コンソールでクラスター内の特定のデータベースとコレクションをリストアする方法を示します。

<Supademo id="cmcss7xi00h8c9st8qsqnutnn" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. リストアするコレクションバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。

1. **Restore** **コレクション** をクリックします。

1. リストアするコレクションを設定し、**Restore** をクリックします。

</Procedures>

### RESTful API を使用する\{#via-restful-api}

次の例では、バックアップファイルから既存のクラスター `inxx-xxxxxxxxxxxxxxx` にコレクションをリストアします。RESTful API の詳細は、[Restore コレクション Backup](/reference/restful/restore-collection-backup-v2) を参照してください。

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/${BACKUP_ID}/restoreCollection" \
--header "Authorization: Bearer ${API_KEY}" \
--header "Content-Type: application/json" \
-d '{
    "destClusterId": "inxx-xxxxxxxxxxxxxxx",
    "dbCollections": [
        {
            "collections": [
                {
                    "collectionName": "medium_articles",
                    "destCollectionName": "restore_medium_articles",
                    "destCollectionStatus": "LOADED"
                }
            ]
        }
    ]
}'
```

以下は出力例です。リストアジョブが生成され、[プロジェクトのジョブセンター](./job-center) で進行状況を確認できます。

```bash
{
  "code": 0,
  "data": {
    "jobId": "job-04bf9335838dzkeydpxxxx"
  }
}
```

## FAQ\{#faq}

**リストアされたクラスターではどの Milvus バージョンが実行されますか？**

リストアされたクラスターの Milvus バージョンは、リストアポリシーまたは明示的なバージョン選択によって決まります。API で特定のバージョンを選択するには、バックアップで使用可能なオプションを照会し、選択したオプションをリストアリクエストに含めます。詳細は、[クラスター全体をリストアする](./restore-from-backup-files#restore-a-full-cluster) を参照してください。
