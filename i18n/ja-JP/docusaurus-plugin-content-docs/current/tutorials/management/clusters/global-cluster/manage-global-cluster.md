---
title: "グローバルクラスターの管理 | Cloud"
slug: /manage-global-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、セカンダリクラスターの追加と削除、グローバルクラスターから通常のクラスターへの変換、グローバルクラスターの完全な削除について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-global-cluster
sidebar_label: "グローバルクラスターの管理"
sidebar_position: 121
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-global-cluster/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# グローバルクラスターの管理

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）および BYOC デプロイメントでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポートされているすべての AWS リージョンで利用できます。リクエストに応じて、Google Cloud の `us-central1` リージョンおよび `us-east4` リージョンでも利用できます。この機能は Microsoft Azure では利用できません。

</FeatureNote>

このページでは、セカンダリクラスターの追加と削除、グローバルクラスターから通常のクラスターへの変換、グローバルクラスターの完全な削除について説明します。

## 事前準備\{#before-you-start}

- **Project Admin** であること。

- プライマリクラスターとセカンダリクラスターの両方とも、一時停止できないことに注意すること。

## セカンダリクラスターを追加する\{#add-secondary-cluster}

リージョンカバレッジを向上させるには、既存のグローバルクラスターに、異なるリージョンのセカンダリクラスターを追加できます。

<Admonition type="info" title="Notes">

グローバルクラスターに追加できるセカンダリクラスターは最大 5 つです。

</Admonition>

新しいセカンダリクラスターを追加すると、Zilliz Cloud がそれをプロビジョニングし、プライマリクラスターからのデータレプリケーションを開始します。新しいセカンダリクラスターは CREATING ステータスで表示され、初回のデータ同期が完了すると RUNNING に移行します。

- **Web コンソールを使用する**

    次のデモでは、1つ以上のセカンダリクラスターを追加する方法を示します。

    <Supademo id="cmkat4dkp1h55ke4xyc8i7c9y" title=""  />

    <Procedures>

    1. 対象のグローバルクラスターに移動します。

    1. 右上隅の **Actions** をクリックします。

    1. **Create Secondary クラスター** をクリックします。

    1. 新しいセカンダリクラスターを設定します。

    1. **Create** をクリックします。

    </Procedures>

- **RESTful API を使用する**

    次の例では、AWS の ap-southeast-1 にデプロイされた `secondary-cluster-ap` という新しいセカンダリクラスターを追加します。API の詳細については、[Add Secondary クラスター](/reference/restful/add-secondary-clusters-v2) を参照してください。

    ```bash
    export API_KEY="YOUR_API_KEY"

    curl --request POST \
      --url "https://api.cloud.zilliz.com/v2/globalClusters/glo-xxxxxxxxxxxxxxxx/secondaryClusters" \
      --header "Authorization: Bearer ${API_KEY}" \
      --header "Accept: application/json" \
      --header "Content-Type: application/json" \
      --data-raw '{
        "secondaryClusters": [
          {
            "clusterName": "secondary-cluster-ap",
            "regionId": "aws-ap-southeast-1"
          }
        ]
      }'
    ```

    出力例は以下の通りです。

    ```bash
    {
      "code": 0,
      "data": {
        "jobId": "job-xxxxxxxxxxxxxxxx"
      }
    }
    ```

## セカンダリクラスターを削除する\{#drop-secondary-cluster}

そのリージョンでのカバレッジが不要になった場合や、コストを削減したい場合は、セカンダリクラスターを削除できます。

セカンダリクラスターを削除すると、以下のようになります。

- 削除されたセカンダリクラスターは、グローバルクラスターのトポロジーから削除されます。

- そのクラスターへのデータレプリケーションは直ちに停止します。

セカンダリクラスターは、Web コンソールまたは RESTful API のいずれかを使用して削除できます。

- **Web コンソールを使用する**

    次のスクリーンショットは、セカンダリクラスターを削除する方法を示しています。

    ![KjCvwgeZWhTEHnb1t3Pc1NoXnCb](https://zdoc-images.s3.us-west-2.amazonaws.com/KjCvwgeZWhTEHnb1t3Pc1NoXnCb.png)

    <Procedures>

    1. 対象のセカンダリクラスターを探します。

    1. **Actions** をクリックします。

    1. **Drop** をクリックします。

    1. クラスター名を入力し、**Drop** をクリックします。

    </Procedures>

- **RESTful API を使用する**

    次の例では、セカンダリクラスターを削除します。API の詳細については、[Delete Global Member Cluster](/reference/restful/delete-global-member-cluster-v2) を参照してください。

    ```bash
    export API_KEY="YOUR_API_KEY"

    curl --request DELETE \
      --url "https://api.cloud.zilliz.com/v2/globalClusters/glo-xxxxxxxxxxxxxxxx/clusters/in01-xxxxxxxxxxxxxxx" \
      --header "Authorization: Bearer ${API_KEY}" \
      --header "Accept: application/json"
    ```

    出力例は以下の通りです。

    ```bash
    {
      "code": 0,
      "data": {
        "globalClusterId": "glo-xxxxxxxxxxxxxxxx",
        "clusterId": "in01-xxxxxxxxxxxxxxx",
        "prompt": "The cluster has been deleted. If you consider this action to be an error, you have the option to restore the deleted cluster from the recycle bin within a 30-day period. Kindly note, this recovery feature does not apply to free clusters."
      }
    }
    ```

## グローバルクラスターを通常のクラスターに変換する\{#convert-a-global-cluster-to-a-regular-cluster}

マルチリージョン機能が不要になったものの、プライマリクラスターとそのデータを保持したい場合は、グローバルクラスターを通常の Dedicated クラスターに戻すことができます。

グローバルクラスターを通常のクラスターに変換するには、次の手順を実行する必要があります。

<Procedures>

1. まず、すべてのセカンダリクラスターを[削除](./manage-global-cluster#drop-secondary-cluster)します。

1. **Global Cluster** ページで、**Actions** ドロップダウンから **Remove Global Endpoint** をクリックします。

    ![Qg0Mw7gCGh9vlfbMpxockJPVnUg](https://zdoc-images.s3.us-west-2.amazonaws.com/Qg0Mw7gCGh9vlfbMpxockJPVnUg.png)

</Procedures>

RESTful API を使用してグローバルエンドポイントを削除することもできます。以下はその例です。詳細については、[Remove Global Endpoint](/reference/restful/remove-global-endpoint-v2) を参照してください。

```bash
export API_KEY="YOUR_API_KEY"

curl --request POST \
  --url "https://api.cloud.zilliz.com/v2/globalClusters/glo-xxxxxxxxxxxxxxxx/removeGlobalEndpoint" \
  --header "Authorization: Bearer ${API_KEY}" \
  --header "Accept: application/json"
```

グローバルエンドポイントを削除すると、グローバルエンドポイント経由で接続しているすべてのアプリケーションが直ちに切断されます。アプリケーションコード内の接続エンドポイントを必ず更新してください。次の表は、変換後に発生する内容を示しています。


| **項目** | **動作** |
| --- | --- |
| グローバルエンドポイント | 直ちに削除されます。これを使用しているクライアントは切断されます。 |
| プライマリクラスター | 通常の Dedicated クラスターになります。すべてのデータを保持したまま実行を継続します。 |
| データレプリケーション | 停止します。データレプリケーションメトリクスは削除されます。 |
| グローバルクラスターのメタデータ | クリアされます（グローバルクラスター ID、トポロジー）。 |
| バックアップポリシー | 変更されずに、元のプライマリクラスターに残ります。 |
| 請求 | [データ転送](/docs/data-transfer-cost) の課金は停止します。残りのクラスターは、通常の [Dedicated クラスター](/docs/dedicated-cluster-cost) として請求されます。 |



## グローバルクラスターを削除する\{#drop-global-cluster}

グローバルクラスターを完全に削除するには、まずすべてのセカンダリクラスターを[削除](./manage-global-cluster#drop-secondary-cluster)し、次にプライマリクラスターを削除します。プライマリクラスターが削除されると、グローバルクラスターは自動的に削除されます。
