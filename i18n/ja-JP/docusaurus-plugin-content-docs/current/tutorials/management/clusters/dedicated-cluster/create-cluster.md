---
title: "クラスターを作成 | Cloud"
slug: /create-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Dedicated クラスターは、一貫して予測可能なパフォーマンスが求められる本番ワークロード向けに、分離された予約済み環境を提供します。このオプションは、持続的な高スループットとレイテンシーに敏感なアプリケーションに最適です。 | Cloud"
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

Dedicated クラスターは、一貫して予測可能なパフォーマンスが求められる本番ワークロード向けに、分離された予約済み環境を提供します。このオプションは、持続的な高スループットとレイテンシーに敏感なアプリケーションに最適です。

<Admonition type="info" title="Notes">

このトピックでは、Dedicated クラスターの作成方法について説明します。Free クラスターまたは Serverless クラスターを作成する場合は、[Free & Serverless クラスター](./free-and-serverless-clusters) を参照してください。

</Admonition>

## 事前準備\{#prerequisites}

以下を満たしていることを確認してください。

- Zilliz Cloud に登録していること。Zilliz Cloud への登録については、「Zilliz Cloud への登録」を参照してください。



- クラスターを作成する組織またはプロジェクトの所有権を持っていること。ロールと権限の詳細については、「アクセス制御の説明」を参照してください。

## Dedicated クラスターを作成する\{#create-a-dedicated-cluster}

<NextChannel action="exclude">

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

次のデモでは、**Dedicated** クラスターの作成方法を示します。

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
    | **Milvus Version** | Dedicated クラスターの Milvus バージョンを選択します。安定版（**GA**）がデフォルトで選択され、本番ワークロードに推奨されます。新しい機能を試すには、**Public Preview** と表示されたバージョンを選択してください。このバージョンは評価および重要度の低い本番ワークロードに適しています。機能は一般提供前に変更される可能性があります。 |
    | **クラスター Type** | クラスターのパフォーマンス要件に合ったクラスタータイプを選択します。詳細については、[適切なクラスタータイプを選択する](./cu-types-explained) を参照してください。 |
    | **Query CU** | クラスターのクエリ CU 数を選択します。個人用メールアドレスで作成された組織の場合、支払い方法が設定されていても、Dedicated クラスターの最大クエリ CU サイズは 32 です。<br/>Enterprise プロジェクトでクラスターを作成する場合、オートスケーリングはデフォルトで有効になっています。入力ボックスに値を入力するか、スライダーをドラッグして、オートスケーリングの最小および最大クエリ CU 数を設定できます。オートスケーリングの詳細については、[オートスケーリング](./auto-scaling) を参照してください。 |
    | **Backup Policy (optional)** | 作成するクラスターの自動バックアップポリシーを決定します。バックアップポリシーの詳細については、[自動バックアップをスケジュールする](./schedule-automatic-backups) を参照してください。 |
    | **Replica** | クラスターのレプリカ数です。 |

    <Admonition type="info" title="Notes">

    - 安定版（GA）の Milvus バージョンがデフォルトで選択されます。新しい機能を試すには、パブリックプレビューバージョンを選択してください。作成後、クラスターを以前の Milvus バージョンにダウングレードすることはできません。

    - クラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細については、[SDK のインストール](./install-sdks) を参照してください。

    - Milvus 3.0 クラスターは[グローバルクラスター](./global-cluster-explained)に変換できません。クラスターをグローバルクラスターに変換する予定がある場合は、Milvus 2.6 を選択してください。

    - パブリックプレビューバージョンは、評価および重要度の低い本番ワークロードに適しています。機能は一般提供前に変更される可能性があります。

    </Admonition>

1. **Create クラスター** をクリックします。

</Procedures>

クラスターの作成中に、一度だけ表示されるクラスターの認証情報（ユーザーとパスワード）を保存する必要があります。

クラスターのステータスが「Running」に変わると、クラスターは正常に作成されたことになります。その後、クラスターのエンドポイントとトークンをコピーし、それらを使用してクラスターに[接続](./connect-to-clusters)できます。

</TabItem>

<TabItem value="Bash">

- **デフォルトの Milvus バージョンで Dedicated クラスターを作成する**

    デフォルトでは、Zilliz Cloud は安定版（GA）の Milvus バージョンで Dedicated クラスターを作成します。リクエストで Milvus バージョンを指定する必要はありません。

    リクエストは以下の例に類似したものになります。`YOUR_API_KEY` を API キーに置き換えてください。詳細については、[Create Dedicated クラスター](/reference/restful/create-dedicated-cluster-v2) を参照してください。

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

    - `projectId`: クラスターを作成するプロジェクトの ID です。プロジェクト ID を一覧表示するには、[List Projects](/reference/restful/list-projects-v2) 操作を呼び出します。

    - `regionId`: クラスターを作成するクラウドリージョンの ID です。利用可能なクラウドリージョン ID を取得するには、[List Cloud Regions](/reference/restful/list-cloud-regions-v2) 操作を呼び出します。

    - `cuType`: クラスターのタイプです。有効な値は、Performance-optimized、Capacity-optimized、Tiered-storage です。

    - `cuSize`: クラスターに使用するクエリ CU 数です。値の範囲は 1～2,048 です。個人用メールアドレスで作成された組織の場合、支払い方法が設定されていても、Dedicated クラスターの最大クエリ CU サイズは 32 です。

    - `description`（任意）：クラスターの説明です。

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

    パブリックプレビューバージョンで利用可能な新機能を試したり、データ移行のためにソースクラスターの Milvus バージョンに合わせたりするには、Dedicated クラスターの作成時に特定の Milvus バージョンを選択できます。

    <Procedures>

    1. **List クラスター Version Options** を使用して、利用可能な Milvus バージョンを取得します。

        ```bash
        export TOKEN="YOUR_API_KEY"

        curl --request GET \
             --url "https://api.cloud.zilliz.com/v2/clusters/versions?regionId=gcp-us-west1" \
             --header "Authorization: Bearer ${TOKEN}" \
             --header "Accept: application/json"
        ```

        レスポンス例：

        ```json
        {
          "code": 0,
          "data": [
            {
              "regionId": "gcp-us-west1",
              "versions": [
                {"milvusVersion": "2.6.x", "channel": "GA"},
                {"milvusVersion": "3.0.x", "channel": "PUBLIC_PREVIEW"}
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
               "clusterName": "my-preview-cluster",
               "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
               "regionId": "gcp-us-west1",
               "plan": "Enterprise",
               "cuType": "Performance-optimized",
               "cuSize": 1,
               "version": {
                 "milvusVersion": "3.0.x",
                 "channel": "PUBLIC_PREVIEW"
               }
             }'
        ```

        - `version.milvusVersion`: クエリによって返された Milvus バージョンファミリーです。`x` はパッチのプレースホルダーで、たとえば `3.0.x` です。

        - `version.channel`: クエリによって返されたリリースチャネル（`GA` または `PUBLIC_PREVIEW`）です。

    </Procedures>

    <Admonition type="info" title="Notes">

    - 安定版（GA）の Milvus バージョンがデフォルトで選択されます。新しい機能を試すには、パブリックプレビューバージョンを選択してください。作成後、クラスターを以前の Milvus バージョンにダウングレードすることはできません。

    - クラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細については、[SDK のインストール](./install-sdks) を参照してください。

    - Milvus 3.0 クラスターは[グローバルクラスター](./global-cluster-explained)に変換できません。クラスターをグローバルクラスターに変換する予定がある場合は、Milvus 2.6 を選択してください。

    - パブリックプレビューバージョンは、評価および重要度の低い本番ワークロードに適しています。機能は一般提供前に変更される可能性があります。

    </Admonition>

</TabItem>

</Tabs>

</NextChannel>

<NextChannel action="include">

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

次のデモでは、**Dedicated** クラスターの作成方法を示します。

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
    | **Milvus Version** | Dedicated クラスターの Milvus バージョンを選択します。安定版（**GA**）がデフォルトで選択され、本番ワークロードに推奨されます。新しい機能を試すには、**Public Preview** と表示されたバージョンを選択してください。このバージョンは評価および重要度の低い本番ワークロードに適しています。機能は一般提供前に変更される可能性があります。Milvus 3.0.x を実行するクラスターでは、カスタマーマネージド暗号化キー（CMEK）はサポートされていません。 |
    | **クラスター Type** | クラスターのパフォーマンス要件に合ったクラスタータイプを選択します。詳細については、[適切なクラスタータイプを選択する](./cu-types-explained) を参照してください。 |
    | **Query CU** | クラスターのクエリ CU 数を選択します。個人用メールアドレスで作成された組織の場合、支払い方法が設定されていても、Dedicated クラスターの最大クエリ CU サイズは 32 です。<br/>Enterprise プロジェクトでクラスターを作成する場合、オートスケーリングはデフォルトで有効になっています。入力ボックスに値を入力するか、スライダーをドラッグして、オートスケーリングの最小および最大クエリ CU 数を設定できます。オートスケーリングの詳細については、[オートスケーリング](./auto-scaling) を参照してください。 |
    | **Backup Policy (optional)** | 作成するクラスターの自動バックアップポリシーを決定します。バックアップポリシーの詳細については、[自動バックアップをスケジュールする](./schedule-automatic-backups) を参照してください。 |
    | **Replica** | クラスターのレプリカ数です。 |

    <Admonition type="info" title="Notes">

    - 安定版（GA）の Milvus バージョンがデフォルトで選択されます。新しい機能を試すには、パブリックプレビューバージョンを選択してください。作成後、クラスターを以前の Milvus バージョンにダウングレードすることはできません。

    - クラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細については、[SDK のインストール](./install-sdks) を参照してください。

    - Milvus 3.0 クラスターは[グローバルクラスター](./global-cluster-explained)に変換できません。クラスターをグローバルクラスターに変換する予定がある場合は、Milvus 2.6 を選択してください。

    - パブリックプレビューバージョンは、評価および重要度の低い本番ワークロードに適しています。機能は一般提供前に変更される可能性があります。

    </Admonition>

1. **Create クラスター** をクリックします。

</Procedures>

クラスターの作成中に、一度だけ表示されるクラスターの認証情報（ユーザーとパスワード）を保存する必要があります。

クラスターのステータスが「Running」に変わると、クラスターは正常に作成されたことになります。その後、クラスターのエンドポイントとトークンをコピーし、それらを使用してクラスターに[接続](./connect-to-clusters)できます。

</TabItem>

<TabItem value="Bash">

- **デフォルトの Milvus バージョンで Dedicated クラスターを作成する**

    デフォルトでは、Zilliz Cloud は安定版（GA）の Milvus バージョンで Dedicated クラスターを作成します。リクエストで Milvus バージョンを指定する必要はありません。

    リクエストは以下の例に類似したものになります。`YOUR_API_KEY` を API キーに置き換えてください。詳細については、[Create Dedicated クラスター](/reference/restful/create-dedicated-cluster-v2) を参照してください。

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

    - `projectId`: クラスターを作成するプロジェクトの ID です。プロジェクト ID を一覧表示するには、[List Projects](/reference/restful/list-projects-v2) 操作を呼び出します。

    - `regionId`: クラスターを作成するクラウドリージョンの ID です。利用可能なクラウドリージョン ID を取得するには、[List Cloud Regions](/reference/restful/list-cloud-regions-v2) 操作を呼び出します。

    - `cuType`: クラスターのタイプです。有効な値は、Performance-optimized、Capacity-optimized、Tiered-storage です。

    - `cuSize`: クラスターに使用するクエリ CU 数です。値の範囲は 1～2,048 です。個人用メールアドレスで作成された組織の場合、支払い方法が設定されていても、Dedicated クラスターの最大クエリ CU サイズは 32 です。

    - `description`（任意）：クラスターの説明です。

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

    パブリックプレビューバージョンで利用可能な新機能を試したり、データ移行のためにソースクラスターの Milvus バージョンに合わせたりするには、Dedicated クラスターの作成時に特定の Milvus バージョンを選択できます。

    <Procedures>

    1. **List Cluster Version Options** を使用して、利用可能な Milvus バージョンを取得します。

        ```bash
        export TOKEN="YOUR_API_KEY"

        curl --request GET \
             --url "https://api.cloud.zilliz.com/v2/clusters/versions?regionId=gcp-us-west1" \
             --header "Authorization: Bearer ${TOKEN}" \
             --header "Accept: application/json"
        ```

        レスポンス例：

        ```json
        {
          "code": 0,
          "data": [
            {
              "regionId": "gcp-us-west1",
              "versions": [
                {"milvusVersion": "2.6.x", "channel": "GA"},
                {"milvusVersion": "3.0.x", "channel": "PUBLIC_PREVIEW"}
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
               "clusterName": "my-preview-cluster",
               "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
               "regionId": "gcp-us-west1",
               "plan": "Enterprise",
               "cuType": "Performance-optimized",
               "cuSize": 1,
               "version": {
                 "milvusVersion": "3.0.x",
                 "channel": "PUBLIC_PREVIEW"
               }
             }'
        ```

        - `version.milvusVersion`: クエリによって返された Milvus バージョンファミリーです。`x` はパッチのプレースホルダーで、たとえば `3.0.x` です。

        - `version.channel`: クエリによって返されたリリースチャネル（`GA` または `PUBLIC_PREVIEW`）です。

    </Procedures>

    <Admonition type="info" title="Notes">

    - 安定版（GA）の Milvus バージョンがデフォルトで選択されます。新しい機能を試すには、パブリックプレビューバージョンを選択してください。作成後、クラスターを以前の Milvus バージョンにダウングレードすることはできません。

    - クラスターの Milvus バージョンと互換性のある SDK バージョンを使用してください。詳細については、[SDK のインストール](./install-sdks) を参照してください。

    - Milvus 3.0 クラスターは[グローバルクラスター](./global-cluster-explained)に変換できません。クラスターをグローバルクラスターに変換する予定がある場合は、Milvus 2.6 を選択してください。

    - パブリックプレビューバージョンは、評価および重要度の低い本番ワークロードに適しています。機能は一般提供前に変更される可能性があります。

    </Admonition>

</TabItem>

</Tabs>

</NextChannel>

## 暗号化されたクラスターを作成する\{#create-an-encrypted-cluster}

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）および BYOC デプロイでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は AWS で利用できます。Google Cloud および Microsoft Azure では利用できません。

</FeatureNote>

<NextChannel action="exclude">

暗号化されたクラスターを作成するには、少なくとも 1 つのカスタマーマネージド暗号化キー（CMEK）を Zilliz Cloud に追加する必要があります。詳細については、[データ暗号化用のカスタマーマネージドキー](/docs/cmek) を参照してください。

</NextChannel>

<NextChannel action="include">

暗号化されたクラスターを作成するには、少なくとも 1 つのカスタマーマネージド暗号化キー（CMEK）を Zilliz Cloud に追加する必要があります。Milvus 3.0.x を実行するクラスターでは、CMEK はサポートされていません。詳細については、[データ暗号化用のカスタマーマネージドキー](/docs/cmek) を参照してください。

</NextChannel>

![RGUrbElsSoc61JxikfWcoTCrnHe](https://zdoc-images.s3.us-west-2.amazonaws.com/rgurbelssoc61jxikfwcotcrnhe.png "RGUrbElsSoc61JxikfWcoTCrnHe")

KMS キーを追加したら、次のようにして暗号化されたクラスターを作成できます。

<Procedures>

1. **Choose Deployment Option** セクションで **Dedicated** をクリックします。

1. クラスターのクラウドプロバイダーとリージョンを選択します。

1. **Encryption at Rest with CMEK** を有効にし、既存の KMS キーを選択します。作成するクラスターと同じリージョンにある KMS キーのみ選択できます。

1. 概要を確認し、**Create Cluster** をクリックします。

    ![Iy8JbR19eoBQ4YxV1PjcLfUinl7](https://zdoc-images.s3.us-west-2.amazonaws.com/iy8jbr19eobq4yxv1pjclfuinl7.png "Iy8JbR19eoBQ4YxV1PjcLfUinl7")

    暗号化されたクラスターの **Overview** ページでは、上の図に示すように、クラスター名の右側にキーアイコンがあります。暗号化されたクラスター内で作成されたすべてのコレクションは、デフォルトで暗号化されます。

</Procedures>

## よくある質問\{#faq}

**クラスターの作成時に Milvus バージョンを指定できますか？**

はい。複数の Milvus バージョンが利用可能な場合は、Dedicated クラスターの作成時にバージョンを選択できます。安定版（GA）がデフォルトで選択されます。

Free クラスターまたは Serverless クラスターでは、バージョンを選択できません。

パブリックプレビュー機能のために既存の Dedicated クラスターをアップグレードするには、[クラスターの管理](/docs/manage-cluster#upgrade-cluster-for-preview-features) を参照してください。
