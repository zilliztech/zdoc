---
title: "バックアップファイルからのリストア | BYOC"
slug: /restore-from-backup-files
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud のリストア機能では、偶発的なデータ損失、破損、システム障害が発生した場合にバックアップファイルからデータを復旧でき、ビジネスの継続性を確保できます。インシデントからの復旧、意図しない変更の取り消し、テスト用クラスターのクローン作成を最小限の中断で行うための信頼性の高い方法です。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-restore-from-backup-files
sidebar_label: "バックアップファイルからのリストア"
sidebar_position: 92
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/restore-from-backup-files/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# バックアップファイルからのリストア

Zilliz Cloud のリストア機能では、偶発的なデータ損失、破損、システム障害が発生した場合にバックアップファイルからデータを復旧でき、ビジネスの継続性を確保できます。インシデントからの復旧、意図しない変更の取り消し、テスト用クラスターのクローン作成を最小限の中断で行うための信頼性の高い方法です。

このガイドでは、バックアップファイルからクラスター全体またはクラスターの一部をリストアする方法について説明します。

## 制限事項\{#limits}

<NextChannel action="exclude">

- **アクセス制御**: プロジェクト管理者、組織のオーナー、またはバックアップ権限を持つカスタムロールである必要があります。

</NextChannel>

<NextChannel action="include">

- **アクセス制御**: プロジェクト管理者、組織のオーナー、またはバックアップ権限を持つカスタムロールである必要があります。

- **暗号化**: ターゲットクラスターが Milvus 3.0.x で実行されている場合、CMEK を有効にできません。

</NextChannel>

## クラスター全体をリストアする\{#restore-a-full-cluster}

クラスター全体を、すべてのデータベースとコレクションを含めて**新しい**クラスターにリストアできます。これは、テストまたは復旧用に環境をクローンする場合に役立ちます。クラスター全体をリストアするには、バックアップファイルがクラスターバックアップである必要があります。

リストア中には、次の項目も構成できます。

- RBAC 設定を含めるかどうかを選択します。

- リストアされた新しいクラスターの Milvus バージョンを選択します。

    - 使用可能なオプションは、バックアップ、ソースクラスターのリージョン、バックアップと機能の互換性によって異なります。オプションには、安定版（GA）バージョン、パブリックプレビューバージョン、またはバックアップに記録された元のバージョンが含まれる場合があります。

    - 元のバージョンは、バックアップがサポート対象のリストア期間内にあり、互換性要件を満たしている場合にのみ使用できます。



- CMEK で保存時の暗号化を有効にするかどうかを選択します。詳細については、[カスタマー管理の暗号化キー](/docs/byoc/cmek) を参照してください。

リストア後、`db_admin` ユーザーに対して**新しいパスワード**が生成されます。このパスワードを使用して、リストアされたクラスターに接続します。

### Web コンソールを使用する\{#via-web-console}

次のデモでは、Zilliz Cloud Web コンソールでクラスター全体をリストアする方法を示します。

<Supademo id="cmcsruzjd0gyo9st8kcjye30i" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションペインで **Backups** をクリックします。

1. リストアするクラスターバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。

1. **Restore** をクリックして **Full クラスター** を選択します。

1. リストアするクラスターの Milvus バージョンを含む設定を構成し、**Restore** をクリックします。使用可能なバージョンは、バックアップと互換性要件によって異なります。

</Procedures>

### RESTful API を使用する\{#via-restful-api}

次の例では、既存のバックアップファイルからクラスター全体を、`Dedicated-01-backup` という名前の新しいクラスターにリストアします。RESTful API の詳細については、[クラスターバックアップのリストア](/reference/restful/restore-cluster-backup-v2) を参照してください。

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
     <td><p>リストア後にコレクションのロード状態を維持するかどうかです。使用可能なオプションは次のとおりです。</p><ul><li><p><code>KEEP</code>: 元のコレクション状態を維持します。</p></li><li><p><code>RELEASE</code>: すべてのコレクションを解放します。</p></li></ul></td>
   </tr>
   <tr>
     <td><p><code>restoreVersionPolicy</code></p></td>
     <td><p>リストアされたクラスターの互換性のある Milvus バージョンです。使用可能なオプションは次のとおりです。</p><ul><li><p><code>ORIGINAL</code>: クラスターを元の互換性のある Milvus バージョンにリストアします。</p></li><li><p><code>LATEST</code>: 使用可能な最新の GA Milvus バージョンにクラスターをリストアします。</p></li></ul><p><code>version</code> とは相互排他的です。特定の Milvus バージョンを選択するには、後述の <a href="./restore-from-backup-files#restore-with-a-specific-milvus-version">特定の Milvus バージョンでリストアする</a> を参照してください。</p></td>
   </tr>
</table>

出力例は次のとおりです。リストアジョブが生成され、[プロジェクトのジョブセンター](/docs/byoc/job-center) で進捗を確認できます。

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

返された `versions` リストからオプションを選択し、リストアリクエストの `version` オブジェクトとして含めます。たとえば、レスポンスに次のオプションが含まれている場合:

```json
{
  "milvusVersion": "2.6.x",
  "channel": "ORIGIN"
}
```

前述のリストアリクエストの `restoreVersionPolicy` を次のように置き換えます:

```bash
"version": {
  "milvusVersion": "2.6.x",
  "channel": "ORIGIN"
}
```

`ORIGIN` チャネルは、バックアップに記録された正確な Milvus バージョンにリストアします。他に使用可能なチャネルには `GA` および `PUBLIC_PREVIEW` があります。リストア対象のバックアップで返されたオプションのみを使用してください。

<Admonition type="info" title="Notes">

- `version` と `restoreVersionPolicy` は相互排他的です。同じリクエストに両方を含めないでください。

- `version` を省略した場合、既存のリストアポリシーが適用されます。

- リストアされたクラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細については、[SDK の互換性](/docs/install-sdks#sdk-compatibility) を参照してください。

</Admonition>

## クラスターの一部をリストアする\{#restore-a-partial-cluster}

特定のデータベースとコレクションのみを**既存のクラスター**にリストアすることもできます。

### Web コンソールを使用する\{#via-web-console-1}

次のデモでは、Zilliz Cloud Web コンソールでクラスター内の特定のデータベースとコレクションをリストアする方法を示します。

<Supademo id="cmcss7xi00h8c9st8qsqnutnn" title=""  />

<Procedures>

1. 対象のプロジェクトに移動します。

1. 左側のナビゲーションペインで **Backups** をクリックします。

1. リストアするコレクションバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。

1. **Restore** **コレクション** をクリックします。

1. リストアするコレクションを構成し、**Restore** をクリックします。

</Procedures>

### RESTful API を使用する\{#via-restful-api-1}

次の例では、バックアップファイルからコレクションを既存のクラスター `inxx-xxxxxxxxxxxxxxx` にリストアします。RESTful API の詳細については、[Restore コレクション Backup](/reference/restful/restore-collection-backup-v2) を参照してください。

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

出力例は次のとおりです。リストアジョブが生成され、[プロジェクトのジョブセンター](/docs/byoc/job-center) で進捗を確認できます。

```bash
{
  "code": 0,
  "data": {
    "jobId": "job-04bf9335838dzkeydpxxxx"
  }
}
```

## FAQ\{#faq}

**リストアされたクラスターでは、どの Milvus バージョンが実行されますか？**

リストアされたクラスターの Milvus バージョンは、リストアポリシーまたは明示的なバージョン選択によって異なります。API を使用して特定のバージョンを選択するには、バックアップで使用可能なオプションをクエリし、選択したオプションをリストアリクエストに含めます。詳細については、[クラスター全体をリストアする](./restore-from-backup-files#restore-a-full-cluster) を参照してください。
