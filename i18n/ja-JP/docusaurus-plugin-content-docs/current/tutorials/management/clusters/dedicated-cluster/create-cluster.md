---
title: "クラスターを作成 | Cloud"
slug: /create-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Dedicated クラスターは、一貫して予測可能なパフォーマンスを必要とする本番ワークロード向けに、分離された予約済み環境を提供します。このオプションは、持続的な高スループットとレイテンシーに敏感なアプリケーションに最適です。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-cluster
sidebar_label: "クラスターを作成"
sidebar_position: 29
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-cluster/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# クラスターを作成

Dedicated クラスターは、一貫して予測可能なパフォーマンスを必要とする本番ワークロード向けに、分離された予約済み環境を提供します。このオプションは、持続的な高スループットとレイテンシーに敏感なアプリケーションに最適です。

<Admonition type="info" title="Notes">

このトピックでは、Dedicated クラスターを作成する方法について説明します。Free クラスターまたは Serverless クラスターを作成する場合は、[Free & Serverless クラスター](./free-and-serverless-clusters) を参照してください。

</Admonition>


## 事前準備\{#prerequisites}

以下を満たしていることを確認してください。


- Zilliz Cloud に登録していること。Zilliz Cloud への登録については、「Zilliz Cloud への登録」を参照してください。



- クラスターを作成する組織またはプロジェクトの所有権を持っていること。ロールと権限の詳細については、「アクセス制御の説明」を参照してください。


## Dedicated クラスターを作成する\{#create-a-dedicated-cluster}

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

次のデモでは、**Dedicated** クラスターを作成する方法を示します。

<Supademo id="cmhixsdvu030hxj0imafwl2av" title=""  />

<Procedures>

1. 対象のプロジェクトに移動し、**Real-Time Serving** をクリックします。

1. **Create クラスター** をクリックします。

1. クラスターのデプロイオプションを選択し、クラスターを構成します。

    Dedicated クラスターでは、以下の情報を構成する必要があります。

    | **パラメーター** | **説明** |
    | --- | --- |
    | **クラスター Name** | クラスターの一意の識別子を割り当てます。 |
    | **クラスター Description (optional)** | 最大 255 文字でクラスターの説明を入力します。 |
    | **Milvus Version** | Dedicated クラスターの Milvus バージョンを選択します。対象となる Dedicated クラスターでは、選択できるバージョンは Milvus 3.0 のみで、デフォルトで選択されています。Milvus 3.0.x を実行するクラスターでは、カスタマーマネージド暗号化キー（CMEK）はサポートされていません。 |
    | **クラスター Type** | クラスターのパフォーマンス要件に合ったクラスタータイプを選択します。詳細については、[適切なクラスタータイプを選択する](./cu-types-explained) を参照してください。 |
    | **Query CU** | クラスターのクエリ CU 数を選択します。個人用メールアドレスで作成された組織の場合、支払い方法が設定されていても、Dedicated クラスターの最大クエリ CU サイズは 32 です。<br/>Enterprise プロジェクトでクラスターを作成する場合、オートスケーリングはデフォルトで有効になっています。入力ボックスに値を入力するか、スライダーをドラッグして、オートスケーリングの最小および最大 Query CU 数を設定できます。オートスケーリングの詳細については、[オートスケーリング](./auto-scaling) を参照してください。 |
    | **Backup Policy (optional)** | 作成するクラスターの自動バックアップポリシーを決定します。バックアップポリシーの詳細については、[自動バックアップをスケジュールする](./schedule-automatic-backups) を参照してください。 |
    | **Replica** | クラスターのレプリカ数です。 |

    <Admonition type="info" title="Notes">

    - 対象となる Dedicated クラスターでは、Milvus 3.0 がデフォルトで選択されます。作成後、クラスターを以前の Milvus バージョンにダウングレードすることはできません。

    - クラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細については、[SDK のインストール](./install-sdks) を参照してください。

    - 既に Milvus 3.0.x を実行している Dedicated クラスターを [グローバルクラスター](./global-cluster-explained) に変換することは、まだサポートされていません。

    </Admonition>

1. **Create クラスター** をクリックします。

</Procedures>

クラスターの作成中に、一度だけ表示されるクラスターの認証情報（ユーザーとパスワード）を保存する必要があります。

クラスターのステータスが「Running」になると、クラスターは正常に作成されたことになります。その後、クラスターのエンドポイントとトークンをコピーし、それらを使用してクラスターに[接続](./connect-to-clusters)できます。

</TabItem>

<TabItem value="Bash">

- **デフォルトの Milvus バージョンで Dedicated クラスターを作成する**

    デフォルトでは、Zilliz Cloud は安定版（GA）の Milvus バージョンで Dedicated クラスターを作成します。リクエストで Milvus バージョンを指定する必要はありません。

    リクエストは次の例のようになります。`YOUR_API_KEY` を API キーに置き換えてください。詳細については、[Create Dedicated Cluster](/reference/restful/create-dedicated-cluster-v2) を参照してください。

    ```json
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"

    curl --request POST \
    --url "${BASE_URL}/v2/clusters/createDedicated" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Accept: application/json" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "clusterName": "Cluster-05",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "regionId": "aws-us-west-2",
        "plan": "Standard",
        "cuType": "Performance-optimized",
        "cuSize": 1,
        "description": "A cluster for vector search workloads."
    }'
    ```

    上記のコマンドでは、

    - `TOKEN`: リクエストの認証に使用する API キーです。

    - `clusterName`: 作成するクラスターの名前です。

    - `projectId`: クラスターを作成するプロジェクトの ID です。プロジェクト ID を一覧表示するには、[List Projects](/reference/restful/list-projects-v2) オペレーションを呼び出します。

    - `regionId`: クラスターを作成するクラウドリージョンの ID です。利用可能なクラウドリージョン ID を取得するには、[List Cloud Regions](/reference/restful/list-cloud-regions-v2) オペレーションを呼び出します。

    - `cuType`: クラスターのタイプです。有効な値は、Performance-optimized、Capacity-optimized、Tiered-storage です。

    - `cuSize`: クラスターに使用するクエリ CU 数です。値の範囲は 1～2,048 です。個人用メールアドレスで作成された組織の場合、支払い方法が設定されていても、Dedicated クラスターの最大クエリ CU サイズは 32 です。

    - `description`（任意）: クラスターの説明です。

    出力例は以下の通りです。

    ```json
    {
        "code": 0,
        "data": {
            "clusterId": "inxx-xxxxxxxxxxxxxxx",
            "username": "db_admin",
            "password": "****************",
            "prompt": "successfully submitted, cluster is being created. You can access data about the creation progress and status of your cluster by DescribeCluster API. Once the cluster status is RUNNING, you may access your vector database using the SDK with the admin account and the initial password you specified."
        }
    }
    ```

- **特定の Milvus バージョンで Dedicated クラスターを作成する**

    データ移行のためにソースクラスターの Milvus バージョンに合わせるには、Dedicated クラスターの作成時に Milvus バージョンを指定できます。

    <Procedures>

    1. **List Cluster Version Options** を使用して、利用可能な Milvus バージョンを取得します。

        ```bash
        export TOKEN="YOUR_API_KEY"

        curl --request GET \
             --url "https://api.cloud.zilliz.com/v2/clusters/versions?regionId=gcp-us-west1" \
             --header "Authorization: Bearer ${TOKEN}" \
             --header "Accept: application/json"
        ```

        レスポンス例は以下の通りです。

        ```json
        {
          "code": 0,
          "data": [
            {
              "regionId": "gcp-us-west1",
              "versions": [
                {"milvusVersion": "3.0.x", "channel": "GA"}
              ]
            }
          ]
        }
        ```

    1. 対象リージョンについて返されたバージョンオブジェクトを選択し、クラスター作成リクエストで指定します。例を利用可能なオプションに置き換えてください。

        ```bash
        curl --request POST \
             --url "https://api.cloud.zilliz.com/v2/clusters/createDedicated" \
             --header "Authorization: Bearer ${TOKEN}" \
             --header "Accept: application/json" \
             --header "Content-Type: application/json" \
             --data-raw '{
               "clusterName": "my-cluster",
               "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
               "regionId": "gcp-us-west1",
               "plan": "Enterprise",
               "cuType": "Performance-optimized",
               "cuSize": 1,
               "version": {
                 "milvusVersion": "3.0.x",
                 "channel": "GA"
               }
             }'
        ```

        - `version.milvusVersion`: クエリによって返された Milvus バージョンファミリーです。`x` はパッチのプレースホルダーで、たとえば `3.0.x` です。

        - `version.channel`: クエリによって返されたリリースチャネルです。

    </Procedures>

    <Admonition type="info" title="Notes">

    - 対象となる Dedicated クラスターでは、Milvus 3.0 がデフォルトで選択されます。作成後、クラスターを以前の Milvus バージョンにダウングレードすることはできません。

    - クラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細については、[SDK のインストール](./install-sdks) を参照してください。

    - 既に Milvus 3.0.x を実行している Dedicated クラスターを [グローバルクラスター](./global-cluster-explained) に変換することは、まだサポートされていません。

    </Admonition>

</TabItem>

</Tabs>

## 暗号化されたクラスターを作成する\{#create-an-encrypted-cluster}

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）および BYOC デプロイでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は AWS で利用できます。Google Cloud および Microsoft Azure では利用できません。

</FeatureNote>

暗号化されたクラスターを作成するには、少なくとも 1つのカスタマーマネージド暗号化キー（CMEK）を Zilliz Cloud に追加する必要があります。Milvus 3.0.x を実行するクラスターでは、CMEK はサポートされていません。詳細については、[データ暗号化用のカスタマーマネージドキー](/docs/cmek) を参照してください。

![RGUrbElsSoc61JxikfWcoTCrnHe](https://zdoc-images.s3.us-west-2.amazonaws.com/rgurbelssoc61jxikfwcotcrnhe.png "RGUrbElsSoc61JxikfWcoTCrnHe")

KMS キーを追加したら、次のようにして暗号化されたクラスターを作成できます。

<Procedures>

1. **Choose Deployment Option** セクションで **Dedicated** をクリックします。

1. クラスターのクラウドプロバイダーとリージョンを選択します。

1. **Encryption at Rest with CMEK** を有効にし、既存の KMS キーを選択します。作成するクラスターと同じリージョンにある KMS キーのみ選択できます。

1. 概要を確認し、**Create クラスター** をクリックします。

    ![Iy8JbR19eoBQ4YxV1PjcLfUinl7](https://zdoc-images.s3.us-west-2.amazonaws.com/iy8jbr19eobq4yxv1pjclfuinl7.png "Iy8JbR19eoBQ4YxV1PjcLfUinl7")

    暗号化されたクラスターの **Overview** ページでは、上の図に示すように、クラスター名の右側にキーアイコンがあります。暗号化されたクラスター内で作成されたすべてのコレクションは、デフォルトで暗号化されます。

</Procedures>



## よくある質問\{#faq}

**クラスターの作成時に Milvus バージョンを指定できますか？**

はい。対象となる Dedicated クラスターでは、選択できるバージョンは Milvus 3.0 のみで、デフォルトで選択されています。

Free クラスターまたは Serverless クラスターでは、バージョンを選択できません。

既存の Dedicated クラスターをアップグレードするには、[クラスターの管理](/docs/manage-cluster#upgrade-cluster-for-preview-features) を参照してください。
