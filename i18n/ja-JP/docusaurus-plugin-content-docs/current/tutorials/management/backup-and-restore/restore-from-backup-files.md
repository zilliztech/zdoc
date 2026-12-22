---
title: "バックアップファイルからの復元 | Cloud"
slug: /restore-from-backup-files
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud の復元機能を使用すると、偶発的なデータ損失、データ破損、システム障害が発生した場合に、バックアップファイルからデータを復旧でき、ビジネスの継続性を確保できます。インシデントからの復旧、意図しない変更の取り消し、テスト用のクラスターのクローンを最小限の中断で行うための信頼できる方法です。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-restore-from-backup-files
sidebar_label: "バックアップファイルからの復元"
sidebar_position: 92
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/restore-from-backup-files/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# バックアップファイルからの復元

Zilliz Cloud の復元機能を使用すると、偶発的なデータ損失、データ破損、システム障害が発生した場合に、バックアップファイルからデータを復旧でき、ビジネスの継続性を確保できます。インシデントからの復旧、意図しない変更の取り消し、テスト用のクラスターのクローンを最小限の中断で行うための信頼できる方法です。

このガイドでは、バックアップファイルからクラスター全体またはクラスターの一部を復元する方法について説明します。


<Admonition type="info" title="Notes">

この機能は **Dedicated** クラスターでのみ利用できます。

</Admonition>


## 制限\{#limits}

- **アクセス制御**: Project Admin、Organization Owner、またはバックアップ権限を持つカスタムロールである必要があります。

- **暗号化**: ターゲットクラスターが Milvus 3.0.x を実行している場合は、CMEK（カスタマー管理の暗号化キー）を有効にできません。

## クラスター全体を復元する\{#restore-a-full-cluster}

すべてのデータベースとコレクションを含むクラスター全体を、**新しい**クラスターに復元できます。これは、テストまたは復旧のために環境をクローンする場合に役立ちます。クラスター全体を復元するには、バックアップファイルがクラスターバックアップである必要があります。

Milvus 3.0.x で実行されているクラスターのバックアップでは、Zilliz Cloud はバックアップ内の互換性のある構築済みインデックスファイルを再利用してそれらのインデックスを再構築せずに済むため、復元時間を短縮できます。

復元時には、次の項目も設定できます。

- RBAC 設定を含めるかどうかを選択します。

- 復元先の新しいクラスターの Milvus バージョンを選択します。

    - 利用可能なオプションは、バックアップ、ソースクラスターのリージョン、バックアップと機能の互換性によって異なります。オプションには、安定版（GA）またはバックアップに記録された元のバージョンが含まれる場合があります。

    - 元のバージョンは、バックアップがサポート対象の復元期間内にあり、互換性要件を満たしている場合にのみ利用できます。


- CMEK による保存時の暗号化を有効にするかどうかを選択します。詳細は、[カスタマー管理の暗号化キー](/docs/cmek) を参照してください。



復元後、`db_admin` ユーザーに対して**新しいパスワード**が生成されます。このパスワードを使用して、復元されたクラスターに接続します。

### Web コンソールを使用する\{#via-web-console}

次のデモでは、Zilliz Cloud Web コンソールでクラスター全体を復元する方法を示します。

<Supademo id="cmcsruzjd0gyo9st8kcjye30i" title=""  />

<Procedures>

1. ターゲットプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. 復元するクラスターバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。

1. **Restore** をクリックし、続いて **Full クラスター** を選択します。

1. 復元するクラスターの Milvus バージョンを含む設定を構成し、**Restore** をクリックします。利用可能なバージョンは、バックアップと互換性要件によって異なります。

</Procedures>

### RESTful API を使用する\{#via-restful-api}

次の例では、既存のバックアップファイルから、`Dedicated-01-backup` という名前の新しいクラスターにクラスター全体を復元します。RESTful API の詳細は、[Restore Cluster Backup](/reference/restful/restore-cluster-backup-v2) を参照してください。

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
     <td><p>復元されたクラスターが作成されるターゲットプロジェクトの ID です。</p></td>
   </tr>
   <tr>
     <td><p><code>clusterName</code></p></td>
     <td><p>復元されたクラスターの名前です。</p></td>
   </tr>
   <tr>
     <td><p><code>cuSize</code></p></td>
     <td><p>復元されたクラスターの Query CU サイズです。</p></td>
   </tr>
   <tr>
     <td><p><code>collectionStatus</code></p></td>
     <td><p>復元後にコレクションのロード状態を保持するかどうかを指定します。利用可能なオプションは次の通りです。</p><ul><li><p><code>KEEP</code>: 元のコレクション状態を保持します。</p></li><li><p><code>RELEASE</code>: すべてのコレクションをリリースします。</p></li></ul></td>
   </tr>
   <tr>
     <td><p><code>restoreVersionPolicy</code></p></td>
     <td><p>復元されたクラスターの互換性のある Milvus バージョンです。利用可能なオプションは次の通りです。</p><ul><li><p><code>ORIGINAL</code>: クラスターを元の互換性のある Milvus バージョンに復元します。</p></li><li><p><code>LATEST</code>: 利用可能な最新の GA Milvus バージョンにクラスターを復元します。</p></li></ul><p><code>version</code> と相互排他的です。特定の Milvus バージョンを選択するには、後述の <a href="./restore-from-backup-files#restore-with-a-specific-milvus-version">特定の Milvus バージョンで復元する</a> を参照してください。</p></td>
   </tr>
</table>


出力例は次のとおりです。復元ジョブが生成され、[プロジェクトのジョブセンター](/docs/job-center) で進捗を確認できます。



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

#### 特定の Milvus バージョンで復元する\{#restore-with-a-specific-milvus-version}

特定の Milvus バージョンでクラスターを復元するには、まずバックアップで利用可能なバージョンオプションを取得します。

```bash
curl --request GET \
     --url "${BASE_URL}/v2/clusters/versions?backupId=${BACKUP_ID}" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json"
```

返された `versions` リストからオプションを選択し、復元リクエストに `version` オブジェクトとして含めます。たとえば、レスポンスに次のオプションが含まれているとします。

```json
{
  "milvusVersion": "2.6.x",
  "channel": "ORIGIN"
}
```

前述の復元リクエストの `restoreVersionPolicy` を次に置き換えます。

```bash
"version": {
  "milvusVersion": "2.6.x",
  "channel": "ORIGIN"
}
```

`ORIGIN` チャネルは、バックアップに記録された正確な Milvus バージョンを復元します。その他の利用可能なチャネルには `GA` と `PUBLIC_PREVIEW` があります。復元するバックアップに対して返されたオプションのみを使用してください。

<Admonition type="info" title="Notes">

- `version` と `restoreVersionPolicy` は相互排他的です。同じリクエストに両方を含めないでください。

- `version` を省略すると、既存の復元ポリシーが適用されます。

- 復元されたクラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細は、[SDK の互換性](/docs/install-sdks#sdk-compatibility) を参照してください。

</Admonition>

## クラスターの一部を復元する\{#restore-a-partial-cluster}

特定のデータベースとコレクションのみを**既存のクラスター**に復元することも選択できます。

### Web コンソールを使用する\{#via-web-console-1}

次のデモでは、Zilliz Cloud Web コンソールでクラスター内の特定のデータベースとコレクションを復元する方法を示します。

<Supademo id="cmcss7xi00h8c9st8qsqnutnn" title=""  />

<Procedures>

1. ターゲットプロジェクトに移動します。

1. 左側のナビゲーションで **Backups** をクリックします。

1. 復元するコレクションバックアップファイルを見つけ、**Actions** の下にある **...** をクリックします。

1. **Restore** **コレクション** をクリックします。

1. 復元するコレクションを設定し、**Restore** をクリックします。

</Procedures>

### RESTful API を使用する\{#via-restful-api-1}

次の例では、バックアップファイルから既存のクラスター `inxx-xxxxxxxxxxxxxxx` にコレクションを復元します。RESTful API の詳細は、[Restore コレクション Backup](/reference/restful/restore-collection-backup-v2) を参照してください。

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


出力例は次のとおりです。復元ジョブが生成され、[プロジェクトのジョブセンター](/docs/job-center) で進捗を確認できます。



```bash
{
  "code": 0,
  "data": {
    "jobId": "job-04bf9335838dzkeydpxxxx"
  }
}
```


## 暗号化されたバックアップファイルから復元する\{#restore-from-an-encrypted-backup-file}

暗号化されたバックアップを新しいクラスターに復元する場合、Zilliz Cloud はバックアップファイルに関連付けられた KMS キーを使用して、復元前にデータを復号します。したがって、暗号化を有効にするか無効にするかにかかわらず、バックアップを新しいクラスターに復元できます。

<Admonition type="info" title="Notes">

この機能は、**Business Critical** プロジェクト内の **Dedicated** クラスターでのみ利用できます。

</Admonition>

![WaApbDlaYoywaMxxUMxcQLAOnDe](https://zdoc-images.s3.us-west-2.amazonaws.com/waapbdlayoywamxxumxcqlaonde.png "WaApbDlaYoywaMxxUMxcQLAOnDe")

暗号化されたバックアップからの復元手順は、**Encryption at Rest with CMEK** を有効にするかどうかを除いて、通常の復元とほぼ同じです。

![V1QJb3SK1oGa11xLljhcxKQEnkc](https://zdoc-images.s3.us-west-2.amazonaws.com/v1qjb3sk1oga11xlljhcxkqenkc.png "V1QJb3SK1oGa11xLljhcxKQEnkc")

- このオプションを有効にすると、復元後に作成されるクラスターは、以下で指定する KMS キーを使用して暗号化されます。

- このオプションを無効にすると、復元後に作成されるクラスターは暗号化されません。


## FAQ\{#faq}

**復元されたクラスターでは、どの Milvus バージョンが実行されますか？**

復元されたクラスターの Milvus バージョンは、復元ポリシーまたは明示的なバージョン選択によって異なります。API で特定のバージョンを選択するには、バックアップで利用可能なオプションを照会し、選択したオプションを復元リクエストに含めます。詳細は、[クラスター全体を復元する](./restore-from-backup-files#restore-a-full-cluster) を参照してください。
