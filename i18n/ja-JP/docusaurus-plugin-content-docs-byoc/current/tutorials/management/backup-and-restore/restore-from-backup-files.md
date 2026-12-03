---
title: "バックアップファイルから復元 | BYOC"
slug: /restore-from-backup-files
sidebar_label: "バックアップファイルから復元"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud の復元機能を使用すると、偶発的なデータ損失、破損、またはシステム障害が発生した場合にバックアップファイルからデータを復旧でき、ビジネス継続性を確保できます。インシデントからの復旧、意図しない変更の取り消し、または最小限の影響でテスト用にクラスターを複製するための信頼性の高い方法です。 | BYOC"
type: origin
token: Dd6jwYIGiiz6HWkEPJqcpMA3n6g
sidebar_position: 4
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Supademo from '@site/src/components/Supademo';

import Procedures from '@site/src/components/Procedures';

# バックアップファイルから復元

Zilliz Cloud の復元機能を使用すると、偶発的なデータ損失、破損、またはシステム障害が発生した場合にバックアップファイルからデータを復旧でき、ビジネス継続性を確保できます。これは、インシデントからの復旧、意図しない変更の取り消し、または最小限の影響でテスト用にクラスターを複製するための信頼性の高い方法です。

このガイドでは、バックアップファイルからクラスター全体または一部を復元する方法を説明します。

## 制限\{#limits}

- **アクセス制御**: プロジェクト管理者、組織所有者、またはバックアップ権限を持つカスタムロールが必要です。

## クラスター全体を復元する\{#restore-a-full-cluster}

すべてのデータベースとコレクションを含むクラスター全体を、**新しい**クラスターに復元できます。これは、テストや復旧のために環境を複製する際に便利です。クラスター全体を復元するには、バックアップファイルがクラスターバックアップである必要があります。

復元中に、以下の設定も行えます。

- RBAC 設定を含めるかどうかを選択します。

- 復元される新しいクラスターの Milvus バージョンを選択します。

    <NextChannel action="include">

    - 利用可能なオプションは、バックアップ、ソースクラスターのリージョン、およびバックアップと機能の互換性によって異なります。オプションには、安定版（GA）バージョン、パブリックプレビューバージョン、またはバックアップに記録された元のバージョンが含まれる場合があります。

    - 元のバージョンは、バックアップがサポートされている復元ウィンドウ内にあり、互換性要件を満たしている場合にのみ利用できます。

    </NextChannel>

    <NextChannel action="exclude">

    </NextChannel>

- CMEK による保存時暗号化を有効にするかどうかを選択します。詳細については、[Customer-Managed Encryption Keys](./cmek) を参照してください。

復元後、`db_admin` ユーザー用に**新しいパスワード**が生成されます。このパスワードを使用して復元されたクラスターに接続してください。

### Web コンソールから\{#via-web-console}

以下のデモは、Zilliz Cloud Web コンソールでクラスター全体を復元する方法を示しています。

<Supademo id="cmcsruzjd0gyo9st8kcjye30i" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. 復元するクラスターバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。

1. **Restore** をクリックし、次に **Full クラスター** を選択します。

1. 復元されるクラスターの Milvus バージョンを含む設定を構成し、**Restore** をクリックします。利用可能なバージョンは、バックアップと互換性要件によって異なります。

</Procedures>

### RESTful API 経由\{#via-restful-api}

次の例では、既存のバックアップファイルからクラスター全体を `Dedicated-01-backup` という名前の新しいクラスターに復元します。RESTful API の詳細については、[Restore クラスター Backup](/reference/restful/restore-cluster-backup-v2) を参照してください。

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

以下の表は各パラメーターを説明しています。

<table>
   <tr>
     <th><p><strong>パラメーター</strong></p></th>
     <th><p><strong>説明</strong></p></th>
   </tr>
   <tr>
     <td><p><code>projectId</code></p></td>
     <td><p>復元されたクラスターを作成する対象プロジェクトの ID。</p></td>
   </tr>
   <tr>
     <td><p><code>clusterName</code></p></td>
     <td><p>復元されたクラスターの名前。</p></td>
   </tr>
   <tr>
     <td><p><code>cuSize</code></p></td>
     <td><p>復元されたクラスターの Query CU サイズ。</p></td>
   </tr>
   <tr>
     <td><p><code>collectionStatus</code></p></td>
     <td><p>復元後にコレクションのロード状態を保持するかどうか。利用可能なオプションは次のとおりです。</p><ul><li><p><code>KEEP</code>: 元のコレクション状態を保持します。</p></li><li><p><code>RELEASE</code>: すべてのコレクションを解放します</p></li></ul></td>
   </tr>
   <tr>
     <td><p><code>restoreVersionPolicy</code></p></td>
     <td><p>復元されるクラスターの互換性のある Milvus バージョン。利用可能なオプションは次のとおりです。</p><ul><li><p><code>ORIGINAL</code>: クラスターを元の互換性のある Milvus バージョンに復元します。</p></li><li><p><code>LATEST</code>: 利用可能な最新の GA Milvus バージョンにクラスターを復元します。</p></li></ul> <NextChannel action="include"><p><code>version</code> とは相互に排他的です。特定の Milvus バージョンを選択するには、後述の <a href="./restore-from-backup-files#restore-with-a-specific-milvus-version">特定の Milvus バージョンで復元する</a> を参照してください。</p> </NextChannel></td>
   </tr>
</table>

以下は出力例です。復元ジョブが生成され、進行状況は [プロジェクトジョブセンター](./job-center) で確認できます。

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

<NextChannel action="include">

#### 特定の Milvus バージョンで復元する\{#restore-with-a-specific-milvus-version}

特定の Milvus バージョンでクラスターを復元するには、まずバックアップで利用可能なバージョンのオプションを取得します。

```bash
curl --request GET \
     --url "${BASE_URL}/v2/clusters/versions?backupId=${BACKUP_ID}" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json"
```

返された `versions` リストからオプションを選択し、復元リクエストに `version` オブジェクトとして含めます。たとえば、レスポンスに次のオプションが含まれている場合:

```json
{
  "milvusVersion": "2.6.x",
  "channel": "ORIGIN"
}
```

前述の復元リクエスト内の `restoreVersionPolicy` を次に置き換えます。

```bash
"version": {
  "milvusVersion": "2.6.x",
  "channel": "ORIGIN"
}
```

`ORIGIN` チャネルは、バックアップに記録された正確な Milvus バージョンを復元します。利用可能な他のチャネルには `GA` と `PUBLIC_PREVIEW` があります。復元するバックアップに対して返されたオプションのみを使用してください。

<Admonition type="info" title="Notes">

- `version` と `restoreVersionPolicy` は相互に排他的です。同じリクエストに両方を含めないでください。

- `version` を省略した場合、既存の復元ポリシーが適用されます。

- 復元されたクラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細については、[SDK 互換性](/docs/install-sdks#sdk-compatibility) を参照してください。

</Admonition>

</NextChannel>

## クラスターの一部を復元する\{#restore-a-partial-cluster}

特定のデータベースとコレクションのみを**既存のクラスター**に復元することもできます。

### Web コンソールから\{#via-web-console}

以下のデモは、Zilliz Cloud Web コンソールでクラスター内の特定のデータベースとコレクションを復元する方法を示しています。

<Supademo id="cmcss7xi00h8c9st8qsqnutnn" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. 復元するコレクションバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。

1. **Restore** **コレクション** をクリックします。

1. 復元するコレクションを設定し、**Restore** をクリックします。

</Procedures>

### RESTful API 経由\{#via-restful-api}

次の例では、バックアップファイルからコレクションを既存のクラスター `inxx-xxxxxxxxxxxxxxx` に復元します。RESTful API の詳細については、[Restore コレクション Backup](/reference/restful/restore-collection-backup-v2) を参照してください。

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

以下は出力例です。復元ジョブが生成され、進行状況は [プロジェクトジョブセンター](./job-center) で確認できます。

```bash
{
  "code": 0,
  "data": {
    "jobId": "job-04bf9335838dzkeydpxxxx"
  }
}
```

## FAQ\{#faq}

**復元されたクラスターはどの Milvus バージョンで実行されますか？**

<NextChannel action="include">

復元されたクラスターの Milvus バージョンは、復元ポリシーまたは明示的なバージョン選択によって異なります。API で特定のバージョンを選択するには、バックアップで利用可能なオプションを照会し、選択したオプションを復元リクエストに含めます。詳細については、[クラスター全体を復元する](./restore-from-backup-files#restore-a-full-cluster) を参照してください。

</NextChannel>

<NextChannel action="exclude">

デフォルトでは、クラスター全体の復元では、Zilliz Cloud がサポートする最新の GA メジャーバージョンで対象クラスターが作成されます。

- 過去 30 日以内に作成されたバックアップファイルの場合、元のクラスターが最新の利用可能な Milvus GA バージョンより古い Milvus GA バージョンを使用していた場合は、復元後のクラスターの Milvus バージョンを選択できます。デフォルトでは、Zilliz Cloud はクラスターを最新の GA Milvus バージョンに復元します。

- 30 日より前に作成されたバックアップファイル、またはすでに最新の Milvus GA バージョンを使用しているバックアップファイルの場合、対象の Milvus バージョンは変更できません。

たとえば、最新の利用可能な Milvus GA バージョンが 2.6.x であるとします。

- 過去 30 日以内に作成された 2.5.x のバックアップファイルから復元する場合、Zilliz Cloud はデフォルトで新しいクラスターを 2.6.x に復元しますが、2.5.x に復元することも選択できます。

- 30 日より前に作成された 2.5.x のバックアップファイルから復元する場合、Zilliz Cloud はデフォルトで新しいクラスターを 2.6.x に復元し、対象の Milvus バージョンは変更できません。

- 2.6.x のバックアップファイルから復元する場合、Zilliz Cloud は新しいクラスターを 2.6.x に復元し、対象の Milvus バージョンは変更できません。

</NextChannel>

