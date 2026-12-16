---
title: "グローバルクラスターを作成する | Cloud"
slug: /create-global-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、グローバルクラスターを作成する方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-global-cluster
sidebar_label: "グローバルクラスターを作成する"
sidebar_position: 62
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-global-cluster/source.md"

---

import Procedures from '@site/src/components/Procedures';

# グローバルクラスターを作成する

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）および BYOC デプロイメントでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポートされているすべての AWS リージョンで利用できます。また、リクエストに応じて Google Cloud の `us-central1` リージョンおよび `us-east4` リージョンでも利用できます。この機能は Microsoft Azure では利用できません。

</FeatureNote>

このガイドでは、グローバルクラスターを作成する方法について説明します。

既存のクラスターでグローバルクラスター機能を有効にする必要がある場合は、[クラスターの管理](./manage-cluster#convert-to-a-global-cluster) を参照してください。

## 事前準備\{#before-you-start}

- **Project Admin** であること。

- 現在、この機能はすべての AWS リージョン、および Google Cloud の us-central1 リージョンと us-east4 リージョンで利用できます。Google Cloud のリージョンでグローバルクラスターを作成するには、[お問い合わせください](http://support.zilliz.com)。

- グローバルクラスターは Milvus 3.0.x と互換性があること。

## グローバルクラスターを作成する\{#create-a-global-cluster}

- **ウェブコンソールを使用する**

    <Procedures>

    1. **クラスター Settings** で **Global クラスター** の横にあるスイッチをオンにします。

    1. グローバルクラスターの名前を指定します。

        ![C33Vw8MCshNOoAbDTbjcegOIndd](https://zdoc-images.s3.us-west-2.amazonaws.com/C33Vw8MCshNOoAbDTbjcegOIndd.png)

    1. プライマリクラスターを構成します。

        ![MkZTwsJhfhpKzUbCKcRcJscdnXe](https://zdoc-images.s3.us-west-2.amazonaws.com/MkZTwsJhfhpKzUbCKcRcJscdnXe.png)

        次の表では、パラメーターについて説明します。

        | **パラメーター** | **説明** |
        | --- | --- |
        | クラスター Name | プライマリクラスターの名前です。 |
        | Region | プライマリクラスターがデプロイされているリージョンです。 |
        | Cluster Type | プライマリクラスターのクラスタータイプです。すべてのセカンダリクラスターは、プライマリクラスターと同じクラスタータイプを使用します。 |
        | Query CU | オートスケーリングはデフォルトで有効になっています。入力ボックスに値を入力するか、スライダーをドラッグして、オートスケーリングの Query CU の最小数と最大数を構成できます。オートスケーリングの詳細については、[オートスケーリング](./auto-scaling) を参照してください。<br/>オートスケーリングを無効にすることもできます。<br/>セカンダリクラスターの Query CU 数は、プライマリクラスターに連動します。 |
        | Replica | プライマリクラスターのレプリカ数です。レプリカ数は、プライマリクラスターと各セカンダリクラスターで異なる場合があります。 |

    1. セカンダリクラスターを構成します。**最大 5 つ**のセカンダリクラスターを作成できます。

        ![NjNUwjHuKhGRwObLoyQc1FKxnVh](https://zdoc-images.s3.us-west-2.amazonaws.com/NjNUwjHuKhGRwObLoyQc1FKxnVh.png)

        次の表では、パラメーターについて説明します。

        | **パラメーター** | **説明** |
        | --- | --- |
        | Cluster Name | セカンダリクラスターの名前です。 |
        | Region | セカンダリクラスターがデプロイされているリージョンです。 |
        | Replica | セカンダリクラスターのレプリカ数です。レプリカ数は、プライマリクラスターと各セカンダリクラスターで異なる場合があります。 |

    1. **Create** をクリックします。

        ![Z9xYwy7dKhQMGob52EzcFpAnnmh](https://zdoc-images.s3.us-west-2.amazonaws.com/Z9xYwy7dKhQMGob52EzcFpAnnmh.png)

    </Procedures>

    グローバルクラスターを作成すると、Zilliz Cloud は次の処理を実行します。

    1. グローバルクラスターと、そのプライマリクラスターおよびセカンダリクラスターをプロビジョニングします。すべてのプライマリクラスターとセカンダリクラスターは **CREATING** ステータスで表示されます。

    1. プライマリクラスターとセカンダリクラスターのプロビジョニングが完了すると、クラスターは **RUNNING** ステータスで表示され、データレプリケーションをサポートします。

    データ同期のステータスと遅延は、**Global Cluster** ページの **Global Topology** タブで監視できます。

    ![CLpZwH1e3hd3F1bIXisc6u7GnDg](https://zdoc-images.s3.us-west-2.amazonaws.com/CLpZwH1e3hd3F1bIXisc6u7GnDg.png)

- **RESTful API を使用する**

    次の例では、AWS us-west-2 にデプロイされた 1 つのプライマリクラスターと、AWS eu-west-1 にデプロイされた 1 つのセカンダリクラスターを持つグローバルクラスターを作成します。API の詳細については、[Create Global Cluster](/reference/restful/create-global-cluster-v2) を参照してください。

    ```bash
    export API_KEY="YOUR_API_KEY"

    curl --request POST \
      --url "https://api.cloud.zilliz.com/v2/globalClusters/create" \
      --header "Authorization: Bearer ${API_KEY}" \
      --header "Accept: application/json" \
      --header "Content-Type: application/json" \
      --data-raw '{
        "globalClusterName": "my-global-cluster",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "cuType": "Performance-optimized",
        "cuSize": 4,
        "primaryCluster": {
          "clusterName": "primary-cluster",
          "regionId": "aws-us-west-2"
        },
        "secondaryClusters": [
          {
            "clusterName": "secondary-cluster-eu",
            "regionId": "aws-eu-west-1"
          }
        ]
      }'
    ```

    出力例は以下の通りです。

    ```json
    {
      "code": 0,
      "data": {
        "globalClusterId": "glo-xxxxxxxxxxxxxxxx",
        "username": "db_admin",
        "password": "********",
        "jobId": "job-xxxxxxxxxxxxxxxx"
      }
    }
    ```

    グローバルクラスターを作成する際には、Query CU のオートスケーリングを構成し、プライマリクラスターとセカンダリクラスターにレプリカ数を個別に設定することもできます。以下はその例です。

    ```bash
    curl --request POST \
      --url "https://api.cloud.zilliz.com/v2/globalClusters/create" \
      --header "Authorization: Bearer ${API_KEY}" \
      --header "Accept: application/json" \
      --header "Content-Type: application/json" \
      --data-raw '{
        "globalClusterName": "my-global-cluster",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxx",
        "cuType": "Performance-optimized",
        "autoscaling": {
          "cu": {
            "min": 4,
            "max": 16
          }
        },
        "primaryCluster": {
          "clusterName": "primary-cluster",
          "regionId": "aws-us-west-2",
          "replica": 2
        },
        "secondaryClusters": [
          {
            "clusterName": "secondary-cluster-eu",
            "regionId": "aws-eu-west-1",
            "replica": 1
          }
        ]
      }'
    ```
