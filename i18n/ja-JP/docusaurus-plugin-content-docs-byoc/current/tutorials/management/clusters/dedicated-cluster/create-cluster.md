---
title: "クラスターを作成 | BYOC"
slug: /create-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Dedicated クラスターは、一貫した予測可能なパフォーマンスを必要とする本番ワークロード向けに、分離された予約済み環境を提供します。このオプションは、持続的な高スループットとレイテンシに敏感なアプリケーションに最適です。 | BYOC"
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
import Procedures from '@site/src/components/Procedures';

# クラスターを作成

Dedicated クラスターは、一貫した予測可能なパフォーマンスを必要とする本番ワークロード向けに、分離された予約済み環境を提供します。このオプションは、持続的な高スループットとレイテンシに敏感なアプリケーションに最適です。

<Admonition type="info" title="Notes">

このトピックでは、Dedicated クラスターを作成する方法について説明します。Free クラスターまたは Serverless クラスターを作成するには、[Free & Serverless クラスター](./free-and-serverless-clusters) を参照してください。

</Admonition>


<Admonition type="info" title="Note">

デフォルトでは、BYOC データプレーン内のすべての Dedicated クラスターが、デプロイ時にプロビジョニングされた同じストレージバケットを共有します。作成時に事前に作成したストレージコンテナを各クラスターにバインドするには、[カスタムバケットの使用](./use-custom-bucket-azure) を参照してください。

</Admonition>


## 事前準備\{#prerequisites}

以下を満たしていることを確認してください。



- BYOC プロジェクトがあること。詳細については、以下のページを参照してください。

    - [AWS に BYOC をデプロイする](./deploy-byoc-aws)

    - [AWS に BYOC-I をデプロイする](./deploy-byoc-i-aws)

    - [GCP に BYOC をデプロイ](./deploy-byoc-gcp)

    - [Microsoft Azure での BYOC-I のデプロイ](./deploy-byoc-i-azure)


- クラスターを確立する組織またはプロジェクトの所有権を持っていること。ロールと権限の詳細については、アクセス制御の説明を参照してください。



## クラスターを作成する\{#create-a-cluster}

<Tabs groupId="cluster" defaultValue="Cloud Console" values={[{"label":"Cloud Console","value":"Cloud Console"},{"label":"cURL","value":"Bash"}]}>

<TabItem value="Cloud Console">

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. 目的の組織とプロジェクトを入力します。

1. **Create クラスター** をクリックします。

    ![BYOC クラスターの作成](https://zdoc-images.s3.us-west-2.amazonaws.com/create-cluster-byoc.png "create-クラスター-byoc")

1. **Create New クラスター** ページで、関連するパラメーターを入力します。

    ![クラスター-クラスター-byoc](https://zdoc-images.s3.us-west-2.amazonaws.com/cluster-cluster-byoc.png "クラスター-クラスター-byoc")

    - **クラスター Name**: クラスターの一意の識別子を割り当てます。

    - （任意）**クラスター Description**: クラスターの説明を入力します。

    - **クラスター Settings**:

        - **クラスター Type**: Select a クラスター type that aligns with your cluster's performance requirements. For more information, refer to [Select the Right CU](./cu-types-explained).

        - **Query CU**: クラスターのクエリ CU 数を選択します。

        - **Topology**: クラスターの構造を示すグラフィカル表示です。これには、さまざまなノードのロールとコンピューティングリソースの指定が含まれます。

            - **Proxy**: ユーザー接続を管理し、ロードバランサーでサービスアドレスを簡素化するステートレスノードです。

            - **Query Node**: ベクトル検索とスカラー検索のハイブリッド検索、および増分データ更新を担当します。

            - **Coordinator**: タスクをワーカーノード全体に分散するオーケストレーションセンターです。

            - **Data Node**: 永続化のためのデータ変更とログからスナップショットへの変換を処理します。

    - （任意）**Backup Policy**: 作成するクラスターの自動バックアップポリシーを決定します。バックアップポリシーの詳細については、[自動バックアップのスケジュール](./schedule-automatic-backups) を参照してください。

1. **Create クラスター** をクリックします。

    プロジェクトのリソースクォータを確認するよう求められます。リソースが十分であれば、確認完了後にダイアログボックスは閉じます。十分でない場合は、次のいずれかを実行できます。

    - **Go To Project Resource Settings** をクリックしてプロジェクトのリソース設定を編集するか、

    - **Back to Last Step** をクリックしてクラスター設定を変更します。

    ![ZHZqbofKioaBqNxkeSYcXgtnnwc](https://zdoc-images.s3.us-west-2.amazonaws.com/zhzqbofkioabqnxkesycxgtnnwc.png "ZHZqbofKioaBqNxkeSYcXgtnnwc")

    <Admonition type="info" title="Notes">

    ローリングには、追加のリソースがいくつか必要になります。これらのリソースは使用後に解放されます。

    </Admonition>

    その後、クラスターアクセス用のパブリックエンドポイントとトークンを表示するダイアログにリダイレクトされます。これらの詳細は安全に保管してください。

</Procedures>

</TabItem>

<TabItem value="Bash">

Your request should resemble the following example, where  `{API_KEY}` is your API key used for authentication. For further details, see [Create Dedicated Cluster](/reference/restful/create-dedicated-cluster-v2).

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

- `{API_KEY}`: API リクエストの認証に使用する認証情報です。値を自身の値に置き換えてください。

- `clusterName`: 作成するクラスターの名前です。

- `projectId`: クラスターを作成するプロジェクトの ID です。プロジェクト ID を一覧表示するには、[List Projects](/reference/restful/list-projects-v2) オペレーションを呼び出します。

- `regionId`: クラスターを作成するクラウドリージョンの ID です。利用可能なクラウドリージョン ID を取得するには、[List Cloud Regions](/reference/restful/list-cloud-regions-v2) オペレーションを呼び出します。

- `cuType`: クラスターのタイプです。有効な値は Performance-optimized、Capacity-optimized です。

- `cuSize`: クラスターに使用するクエリ CU 数です。値の範囲は 1〜2,048 です。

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

</TabItem>

</Tabs>


## FAQ\{#faq}

**クラスターを作成するときに Milvus のバージョンを指定できますか？**

はい。複数の Milvus バージョンが利用可能な場合は、Dedicated クラスターを作成するときにバージョンを選択できます。デフォルトでは、安定版（GA）が選択されます。

Free クラスターまたは Serverless クラスターでは、バージョンを選択できません。

既存の Dedicated クラスターをパブリックプレビュー機能用にアップグレードするには、[クラスターの管理](/docs/manage-cluster#upgrade-cluster-for-preview-features) を参照してください。
