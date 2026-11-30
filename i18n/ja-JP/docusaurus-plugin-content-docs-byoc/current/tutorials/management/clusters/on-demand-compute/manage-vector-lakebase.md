---
title: "コンピュートクラスターの管理 | BYOC"
slug: /manage-vector-lakebase
sidebar_label: "コンピュートクラスターの管理"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このガイドでは、Zilliz Cloud のベクトル Lakebase を表示、検査、削除する方法について説明します。 | BYOC"
type: origin
token: L11Mw0GRTiKALikJaEycwj1wnKg
sidebar_position: 3
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# Lake-Search クラスターを管理する

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Enterprise プラン以上でのみ利用できます。

</FeatureNote>

このガイドでは、Zilliz Cloud のベクトル Lakebase を表示、検査、削除する方法について説明します。

コンピュートクラスターは、ベクトル Lakebase の検索ワークロード用のコンピュートを提供します。リクエストが到着すると起動し、アイドル状態になると、クラスターの作成時に構成した自動サスペンドタイムアウトに基づいてゼロにスケールバックします。

コンピュートクラスターを管理するには、対象のプロジェクトで **Project Admin** である必要があります。ロールと権限の詳細については、[プラットフォームユーザーの管理](./manage-platform-users#project-users) を参照してください。

## すべてのベクトル Lakebase を表示する\{#view-all-vector-lakebase}

この操作では、プロジェクトおよびリージョン内のベクトル Lakebase を一覧表示します。

### RESTful API を使用する\{#via-restful-api}

```bash
curl --request GET \
     --url "${BASE_URL}/v2/clusters/onDemandClusters?projectId=proj-xxxxxxxxxxxxxxx&regionId=aws-us-west-2" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Accept: application/json"
```

レスポンス例:

```bash
{
    "code": 0,
    "data": {
        "count": 2,
        "onDemandClusters": [
            {
                "projectId": "proj-xxxxxxxxxxxxxxx",
                "clusterId": "inxx-xxxxxxxxxxxxxxx",
                "clusterName": "Cluster-01",
                "regionId": "aws-us-west-2",
                "cuSize": 8,
                "status": "RUNNING",
                "endpoint": "https://proj-xxxxxxxxxxxxxxx.aws-us-west-2.api.zillizcloud.com",
                "privateLink": "",
                "createdBy": "john.doe@zilliz.com",
                "createTime": "2024-04-21T10:15:15Z",
                "autoSuspend": 60,
                "description": "An on-demand cluster for vector search workloads."
            },
            {
                "projectId": "proj-xxxxxxxxxxxxxxx",
                "clusterId": "inxx-xxxxxxxxxxxxxxx",
                "clusterName": "Cluster-02",
                "regionId": "aws-us-west-2",
                "status": "RUNNING",
                "cuSize": 8,
                "endpoint": "https://proj-xxxxxxxxxxxxxxx.aws-us-west-2.api.zillizcloud.com",
                "privateLink": "",
                "createdBy": "john.doe@zilliz.com",
                "createTime": "2024-04-21T10:15:16Z",
                "autoSuspend": 60,
                "description": "An on-demand cluster for vector search workloads."
            }
        ]
    }
}
```

### Web コンソールを使用する\{#via-web-console}

![W3nYwPc0AhxRDWbjEsWceJGVnbh](https://zdoc-images.s3.us-west-2.amazonaws.com/W3nYwPc0AhxRDWbjEsWceJGVnbh.png)

<Procedures>

1. 対象のプロジェクトを開き、クラスターを含むリージョンを選択します。

1. 左側のナビゲーションで **ベクトル Lakebase** を展開し、**コンピュートクラスター** を選択します。

1. 一覧でクラスターを探し、そのステータスを確認します。

</Procedures>

## コンピュートクラスターの詳細を確認する\{#check-the-details-of-a-compute-cluster}

コンピュートクラスターのステータスと構成を確認します。

### RESTful API を使用する\{#via-restful-api}

```bash
curl --request GET \
     --url "${BASE_URL}/v2/on-demand-compute?projectId=proj-09ee1f4b1151d5dd1edbc5&regionId=aws-us-west-2" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Accept: application/json"
```

レスポンス例:

```bash
{
  "code": 0,
  "data": {
    "projectId": "proj-09ee1f4b1151d5dd1edbc5",
    "regionId": "aws-us-west-2",
    "status": "enabled"
  }
}
```

### Web コンソールを使用する\{#via-web-console}

![XiWTwTJ3mhgjHBbS5dycYi4bn4c](https://zdoc-images.s3.us-west-2.amazonaws.com/XiWTwTJ3mhgjHBbS5dycYi4bn4c.png)

<Procedures>

1. プロジェクトとリージョンの [ベクトル Lakebase の一覧](./manage-vector-lakebase#via-web-console) を開きます。

1. 確認するクラスターの名前を選択します。

1. **Overview** タブで、クラスターのステータス、接続の詳細、コンピュート設定を確認します。

</Procedures>

## クラスターのステータスを理解する\{#understand-cluster-status}

ベクトル Lakebase は、リクエストのアクティビティに基づいてステータスを自動的に変更します。

| ステータス | 説明 |
| --- | --- |
| `RUNNING` | クラスターにはアクティブなコンピュートリソースがあり、検索またはクエリのリクエストを処理できます。 |
| `SUSPENDED` | 構成したアイドルタイムアウト後に、クラスターがゼロにスケールバックしました。サスペンド中はコンピュートコストが発生しません。 |
| `DELETING` | クラスターは削除中であり、使用できません。 |

サスペンドされたコンピュートクラスターにリクエストが到着すると、Zilliz Cloud はそのワークロード用のコンピュートリソースを起動します。構成した `autoSuspend` 期間内にリクエストを受信しなかった場合、クラスターはゼロにスケールバックします。

## コンピュートクラスターの名前を変更する\{#rename-a-compute-cluster}

- **RESTful API を使用する**

    次の例では、クラスター名を変更します。詳細については、[ベクトル Lakebase の更新](/reference/restful/update-on-demand-cluster-v2) を参照してください。

    ```bash
    curl --request PATCH \
    --url "${BASE_URL}/v2/clusters/onDemandClusters/${CLUSTER_ID}" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "OrgId: org-xxxxxxxxxxxxxxxxxxx" \
    --header "Content-Type: application/json" \
    -d '{
        "clusterName": "New Cluster Name"
    }'
    ```

    出力例は次のとおりです。

    ```json
    {
        "code": 0,
        "data": {
            "clusterId": "inxx-xxxxxxxxxxxxxxx",
            "prompt": "successfully submitted. Cluster is being upgraded, which is expected to take several minutes. You can access data about the creation progress and status of your cluster by DescribeCluster API. Once the cluster status is RUNNING, you may access your vector database using the SDK."
        }
    }
    ```

- **Web コンソールを使用する**

    <Procedures>

    1. クラスターの [概要ページ](./manage-vector-lakebase#via-web-console) を開きます。

    1. **Actions** を開き、**Edit** を選択します。

        ![クラスターの Actions メニューの Edit](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-in-the-cluster-actions-menu.png "クラスターの Actions メニューの Edit")

    1. **クラスター Name** に新しい名前を入力し、**Save** をクリックします。

        ![コンピュートクラスターの編集ダイアログの クラスター Name と Save](https://zdoc-images.s3.us-west-2.amazonaws.com/cluster-name-and-save-in-the-edit-on-demand-cluster-dialog.png "コンピュートクラスターの編集ダイアログの クラスター Name と Save")

    </Procedures>

## コンピュートクラスターの説明を編集する\{#edit-the-description-of-a-compute-cluster}

- **RESTful API を使用する**

    次の例では、クラスターの説明を変更します。詳細については、[ベクトル Lakebase の更新](/reference/restful/update-on-demand-cluster-v2) を参照してください。

    ```bash
    curl --request PATCH \
    --url "${BASE_URL}/v2/clusters/onDemandClusters/${CLUSTER_ID}" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "OrgId: org-xxxxxxxxxxxxxxxxxxx" \
    --header "Content-Type: application/json" \
    -d '{
        "description": ""
    }'
    ```

    出力例は次のとおりです。

    ```json
    {
        "code": 0,
        "data": {
            "clusterId": "inxx-xxxxxxxxxxxxxxx",
            "prompt": "successfully submitted. Cluster is being upgraded, which is expected to take several minutes. You can access data about the creation progress and status of your cluster by DescribeCluster API. Once the cluster status is RUNNING, you may access your vector database using the SDK."
        }
    }
    ```

- **Web コンソールを使用する**

    <Procedures>

    1. クラスターの [概要ページ](./manage-vector-lakebase#via-web-console) を開きます。

    1. **Actions** を開き、**Edit** を選択します。

        ![クラスターの Actions メニューの Edit](https://zdoc-images.s3.us-west-2.amazonaws.com/edit-in-the-cluster-actions-menu.png "クラスターの Actions メニューの Edit")

    1. **Description** に新しい説明を入力し、**Save** をクリックします。

        ![コンピュートクラスターの編集ダイアログの Description と Save](https://zdoc-images.s3.us-west-2.amazonaws.com/description-and-save-in-the-edit-on-demand-cluster-dialog.png "コンピュートクラスターの編集ダイアログの Description と Save")

    </Procedures>

## コンピュートクラスターを変更する\{#modify-a-compute-cluster}

コンピュートクラスターの名前、説明、自動サスペンド設定などの設定を変更できます。

- **RESTful API を使用する**

    既存のコンピュートクラスターの名前、説明、自動サスペンド時間、クエリ CU 数を変更できます。詳細については、[ベクトル Lakebase の更新](/reference/restful/update-on-demand-cluster-v2) を参照してください。

    ```bash
    export TOKEN="YOUR_API_KEY"
    export CLUSTER_ID="inxx-xxxxxxxxxxxxxxx"
    
    curl --request PATCH \
         --url "https://${BASE_URL}/v2/clusters/onDemandClusters/in07-7d6ac8697204a6a" \
         --header "Authorization: Bearer ${API_KEY}" \
         --header "Accept: application/json" \
         --header "Content-Type: application/json" \
         --data-raw '{
            "autoSuspend": "5m",
            "clusterName": "my-on-demand-updated",
            "description": "Updated on-demand cluster description",
            "cuSize": 32
          }'
    ```

    出力例は次のとおりです。

    ```bash
    {
      "code": 0,
      "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "prompt": "Successfully submitted."
      }
    }
    ```

- **Web コンソールを使用する**

    Web コンソールでは、既存のコンピュートクラスターのクラスター名、説明、自動サスペンド時間、クエリ CU 数を変更できます。

    ![M2XMwoWoih17BRbqhGhcb6i9njg](https://zdoc-images.s3.us-west-2.amazonaws.com/M2XMwoWoih17BRbqhGhcb6i9njg.png)

    <Procedures>

    1. クラスターの [概要ページ](./manage-vector-lakebase#via-web-console) を開きます。

    1. **Actions** を開き、**Edit** を選択します。

    1. コンピュートクラスターの以下の設定を変更できます：

        - コンピュートクラスター名

        - 説明

        - Query CU

        - Auto Suspend

    1. **Save** をクリックします。

    </Procedures>

## キープウォームスケジュールを構成する\{#configure-a-keep-warm-schedule}

キープウォームスケジュールを使用すると、毎週繰り返される時間枠の間、コンピュートクラスターを実行状態に保つことができます。キープウォーム時間枠が開始されると、Zilliz Cloud はコンピュートクラスターがサスペンドされている場合に再開します。時間枠の間は、`Auto Suspend` が抑止されます。時間枠が終了すると、コンピュートクラスターは既存の自動サスペンドポリシーに再び従います。

キープウォームスケジュールは、`Auto Suspend` を永続的に無効化するものではなく、キープウォーム時間枠が終了したときにコンピュートクラスターをアクティブにサスペンドするものでもありません。

<Admonition type="info" title="Note">

キープウォーム時間枠の間にコンピュートクラスターをサスペンドするには、先にキープウォームスケジュールを無効化または削除します。

</Admonition>

各コンピュートクラスターには、1 つのキープウォームスケジュールを設定できます。スケジュールには 1〜10 個の週次ルールを含めることができます。各ルールは組織のシステムタイムゾーンを使用し、曜日、開始時刻、終了時刻を含みます。

### RESTful API を使用する\{#via-restful-api}

既存のベクトル Lakebase API を使用して、キープウォームスケジュールを構成します。キープウォーム設定は、作成、詳細取得、更新の各 API の `keepWarm` オブジェクトで指定します。

#### キープウォームスケジュールを作成する\{#create-a-keep-warm-schedule}

コンピュートクラスターの作成時にキープウォームスケジュールを構成するには、作成リクエストに `keepWarm` を含めます。

次の例では、平日の `09:00` から `18:00` までのキープウォームスケジュールを設定して、コンピュートクラスターを作成します。

```bash
curl --request POST \
  --url "${BASE_URL}/v2/clusters/createOnDemandCluster" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "OrgId: org-xxxxxxxxxxxxxxxxxxx" \
  --header "Content-Type: application/json" \
  -d '{
    "projectId": "proj-xxxxxxxxxxxxxxxxxxx",
    "regionId": "aws-us-west-2",
    "cuSize": 8,
    "clusterName": "my-on-demand-cluster",
    "autoSuspend": "5m",
    "keepWarm": {
      "enabled": true,
      "schedules": [
        {
          "daysOfWeek": [1, 2, 3, 4, 5],
          "startTime": "09:00",
          "endTime": "18:00"
        }
      ]
    }
  }'
```

レスポンス例:

```json
{
  "code": 0,
  "data": {
    "clusterId": "inxx-xxxxxxxxxxxxxxx",
    "prompt": "successfully submitted. Cluster is being created."
  }
}
```

#### キープウォームスケジュールを表示する\{#view-a-keep-warm-schedule}

次の例では、コンピュートクラスターのキープウォームスケジュールを確認します。

```bash
curl --request GET \
  --url "${BASE_URL}/v2/clusters/onDemandClusters/${CLUSTER_ID}" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "OrgId: org-xxxxxxxxxxxxxxxxxxx" \
  --header "Accept: application/json"
```

レスポンス例:

```json
{
  "code": 0,
  "data": {
    "clusterId": "inxx-xxxxxxxxxxxxxxx",
    "clusterName": "my-on-demand-cluster",
    "status": "RUNNING",
    "autoSuspend": 300,
    "keepWarmActive": true,
    "keepWarm": {
      "enabled": true,
      "systemTimezone": "Asia/Shanghai",
      "schedules": [
        {
          "daysOfWeek": [1, 2, 3, 4, 5],
          "startTime": "09:00",
          "endTime": "18:00"
        }
      ],
      "nextTransitionAt": "2026-09-15T10:00:00Z",
      "nextTransitionType": "END"
    }
  }
}
```

スケジュールを構成していない場合、`keepWarm` は `null` になり、`keepWarmActive` は `false` になります。

#### キープウォームスケジュールを更新する\{#update-a-keep-warm-schedule}

キープウォームスケジュールを更新するには、完全な `keepWarm` オブジェクトを含む `PATCH` リクエストを送信します。Zilliz Cloud は既存のスケジュールを送信されたスケジュールに置き換えます。

次の例では、既存のコンピュートクラスターのキープウォームスケジュールを更新します。

```bash
curl --request PATCH \
  --url "${BASE_URL}/v2/clusters/onDemandClusters/${CLUSTER_ID}" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "OrgId: org-xxxxxxxxxxxxxxxxxxx" \
  --header "Content-Type: application/json" \
  -d '{
    "keepWarm": {
      "enabled": true,
      "schedules": [
        {
          "daysOfWeek": [1, 2, 3, 4, 5],
          "startTime": "09:00",
          "endTime": "18:00"
        }
      ]
    }
  }'
```

レスポンス例:

```json
{
  "code": 0,
  "data": {
    "clusterId": "inxx-xxxxxxxxxxxxxxx"
  }
}
```

#### キープウォームスケジュールを無効化する\{#disable-a-keep-warm-schedule}

キープウォームスケジュールを無効化するには、完全な `keepWarm` オブジェクトを含む `PATCH` リクエストを送信し、`enabled` を `false` に設定します。

<Admonition type="info" title="Note">

スケジュールを無効化しても、構成済みのすべてのルールは保持されます。ベクトル Lakebase がキープウォーム時間枠にある場合、Zilliz Cloud はキープウォームモードを直ちに終了します。スケジュールによってコンピュートクラスターがサスペンドされることはありません。

</Admonition>

次の例では、既存のキープウォームスケジュールを無効化します。

```bash
curl --request PATCH \
  --url "${BASE_URL}/v2/clusters/onDemandClusters/${CLUSTER_ID}" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "OrgId: org-xxxxxxxxxxxxxxxxxxx" \
  --header "Content-Type: application/json" \
  -d '{
    "keepWarm": {
      "enabled": false,
      "schedules": [
        {
          "daysOfWeek": [1, 2, 3, 4, 5],
          "startTime": "09:00",
          "endTime": "18:00"
        }
      ]
    }
  }'
```

レスポンス例:

```json
{
  "code": 0,
  "data": {
    "clusterId": "inxx-xxxxxxxxxxxxxxx"
  }
}
```

#### キープウォームスケジュールを削除する\{#delete-a-keep-warm-schedule}

キープウォームスケジュールを削除すると、スケジュールとすべてのルールが削除されます。ベクトル Lakebase、データ、イベント、監査レコードは削除されません。

キープウォームスケジュールを削除するには、空の `schedules` リストを含む `PATCH` リクエストを送信します。

```bash
curl --request PATCH \
  --url "${BASE_URL}/v2/clusters/onDemandClusters/${CLUSTER_ID}" \
  --header "Authorization: Bearer ${TOKEN}" \
  --header "OrgId: org-xxxxxxxxxxxxxxxxxxx" \
  --header "Content-Type: application/json" \
  -d '{
    "keepWarm": {
      "enabled": false,
      "schedules": []
    }
  }'
```

レスポンス例:

```json
{
  "code": 0,
  "data": {
    "clusterId": "inxx-xxxxxxxxxxxxxxx"
  }
}
```

### Web コンソールを使用する\{#via-web-console}

![EnHUwxZCUhT8hlbvMJRchiAQnfY](https://zdoc-images.s3.us-west-2.amazonaws.com/EnHUwxZCUhT8hlbvMJRchiAQnfY.png)

<Procedures>

1. クラスターの [概要ページ](./manage-vector-lakebase#via-web-console) を開きます。

1. **Actions** を開き、**Edit Keep-warm** を選択します。

1. **Enable Schedule** をオンにします。

1. **Rules** で、最初のルールの曜日を選択します。

1. それらの曜日に **Start Time** と **End Time** を設定します。

1. 別の週次ルールを追加するには、**+ Rule** をクリックし、その曜日と時刻を設定します。

1. **Save** をクリックします。

</Procedures>

クラスターの詳細ページには、キープウォームスケジュールのステータスが表示されます。スケジュールが構成されている場合は、次回の切り替え時刻も表示されます。

ベクトル Lakebase が現在キープウォーム時間枠にある場合、ページには主要なクラスターステータスの横に補助的な **Keep-warm** タグが表示されます。

![IF04w32RNhEbr7b8OBUcM8n3nnc](https://zdoc-images.s3.us-west-2.amazonaws.com/IF04w32RNhEbr7b8OBUcM8n3nnc.png)

スケジュールを無効化しても、構成済みのすべてのルールは保持されます。ベクトル Lakebase がキープウォーム時間枠にある場合、Zilliz Cloud はキープウォームモードを直ちに終了します。スケジュールによってコンピュートクラスターがサスペンドされることはありません。スケジュールを無効化するには、**Actions** を開き、**Edit Keep-warm** を選択し、**Enable Schedule** をオフにして、**Save** をクリックします。

![OzydwQkLjhVsoBbckHzciUAbnmc](https://zdoc-images.s3.us-west-2.amazonaws.com/OzydwQkLjhVsoBbckHzciUAbnmc.png)

## コンピュートクラスターを削除する\{#drop-a-compute-cluster}

<Admonition type="danger" title="Danger">

コンピュートクラスターを削除すると、直ちに削除され、復元できません。この操作は元に戻せません。

</Admonition>

### RESTful API を使用する\{#via-restful-api}

```bash
curl --request DELETE \
     --url "${BASE_URL}/v2/clusters/onDemandClusters/inxx-xxxxxxxxxxxxxxx" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Accept: application/json"
```

レスポンス例:

```bash
{
  "code": 0,
  "data": {
    "clusterId": "inxx-xxxxxxxxxxxxxxx",
    "status": "DELETING"
  }
}
```

### Web コンソールを使用する\{#via-web-console}

![H9p9wioiohNX3Ub6evBcWGTBnse](https://zdoc-images.s3.us-west-2.amazonaws.com/H9p9wioiohNX3Ub6evBcWGTBnse.png)

<Procedures>

1. クラスターの [概要ページ](./manage-vector-lakebase#via-web-console) を開きます。

1. **Actions** を開き、**Drop** を選択します。

1. 確認ダイアログで、表示されているとおりにクラスター名を入力します。

1. **Drop** をクリックして確定します。

</Procedures>

## 関連トピック\{#related-topics}

- コンピュートクラスターを作成するには、[ベクトル Lakebase の作成](./create-vector-lakebase) を参照してください。

- プロジェクトエンドポイント経由で接続するには、[ベクトル Lakebase 検索用の接続](./connect-for-vector-lakebase) を参照してください。
