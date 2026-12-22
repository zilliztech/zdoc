---
title: "グローバルクラスターの作成 | BYOC"
slug: /create-global-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このガイドでは、グローバルクラスターの作成方法について説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-create-global-cluster
sidebar_label: "グローバルクラスターの作成"
sidebar_position: 62
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-global-cluster/source.md"

---

import Procedures from '@site/src/components/Procedures';

# グローバルクラスターの作成

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Business Critical（SaaS）および BYOC デプロイでのみ利用できます。

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

この機能は、サポートされているすべての AWS リージョンで利用できます。また、リクエストに応じて Google Cloud の `us-central1` および `us-east4` リージョンでも利用できます。この機能は Microsoft Azure では利用できません。

</FeatureNote>

このガイドでは、グローバルクラスターの作成方法について説明します。

既存のクラスターでグローバルクラスター機能を有効にする必要がある場合は、[クラスターの管理](./manage-cluster#convert-to-a-global-cluster) を参照してください。

## 事前準備\{#before-you-start}

- **Project Admin** であることを確認してください。

- 現在、この機能はすべての AWS リージョンと、Google Cloud の us-central1 および us-east4 リージョンで利用できます。Google Cloud のリージョンでグローバルクラスターを作成する場合は、[お問い合わせ](http://support.zilliz.com) ください。

- グローバルクラスターは Milvus 3.0.x と互換性があります。グローバルクラスターを作成する際に、Milvus 3.0 を選択できます。すでに Milvus 3.0.x を実行している既存の Dedicated クラスターをグローバルクラスターに変換することは、まだサポートされていません。

## グローバルクラスターの作成\{#create-a-global-cluster}

- **Web コンソールを使用する場合**

    <Procedures>

    1. **クラスター設定**で、**グローバルクラスター**の横にあるスイッチをオンにします。

    1. グローバルクラスターの名前を指定します。

        ![C33Vw8MCshNOoAbDTbjcegOIndd](https://zdoc-images.s3.us-west-2.amazonaws.com/C33Vw8MCshNOoAbDTbjcegOIndd.png)

    1. プライマリクラスターを設定します。

        ![MkZTwsJhfhpKzUbCKcRcJscdnXe](https://zdoc-images.s3.us-west-2.amazonaws.com/MkZTwsJhfhpKzUbCKcRcJscdnXe.png)

        次の表では、パラメーターについて説明します。

        | **パラメーター** | **説明** |
        | --- | --- |
        | クラスター名 | プライマリクラスターの名前です。 |
        | リージョン | プライマリクラスターがデプロイされるリージョンです。 |
        | クラスタータイプ | プライマリクラスターのクラスタータイプです。すべてのセカンダリクラスターは、プライマリクラスターと同じクラスタータイプを使用します。 |
        | Query CU | オートスケーリングはデフォルトで有効です。入力ボックスに値を入力するか、スライダーをドラッグして、オートスケーリングの Query CU 最小数と最大数を設定できます。オートスケーリングの詳細については、[オートスケーリング](./auto-scaling) を参照してください。<br/>オートスケーリングを無効にすることもできます。<br/>セカンダリクラスターの Query CU 数はプライマリクラスターに従います。 |
        | レプリカ | プライマリクラスターのレプリカ数です。レプリカ数は、プライマリクラスターと各セカンダリクラスターで異なる場合があります。 |

    1. セカンダリクラスターを設定します。**最大5つ**のセカンダリクラスターを作成できます。

        ![NjNUwjHuKhGRwObLoyQc1FKxnVh](https://zdoc-images.s3.us-west-2.amazonaws.com/NjNUwjHuKhGRwObLoyQc1FKxnVh.png)

        次の表では、パラメーターについて説明します。

        | **パラメーター** | **説明** |
        | --- | --- |
        | クラスター名 | セカンダリクラスターの名前です。 |
        | リージョン | セカンダリクラスターがデプロイされるリージョンです。 |
        | レプリカ | セカンダリクラスターのレプリカ数です。レプリカ数は、プライマリクラスターと各セカンダリクラスターで異なる場合があります。 |

    1. **Create** をクリックします。

        ![Z9xYwy7dKhQMGob52EzcFpAnnmh](https://zdoc-images.s3.us-west-2.amazonaws.com/Z9xYwy7dKhQMGob52EzcFpAnnmh.png)

    </Procedures>

    グローバルクラスターを作成すると、Zilliz Cloud は次の処理を実行します。

    1. グローバルクラスターと、そのプライマリクラスターおよびセカンダリクラスターをプロビジョニングします。すべてのプライマリクラスターとセカンダリクラスターは **CREATING** 状態で表示されます。

    1. プライマリクラスターとセカンダリクラスターの両方のプロビジョニングが完了すると、クラスターは **RUNNING** 状態で表示され、データレプリケーションをサポートします。

    **グローバルクラスター**ページの **Global Topology** タブで、データ同期の状態と遅延を監視できます。

    ![CLpZwH1e3hd3F1bIXisc6u7GnDg](https://zdoc-images.s3.us-west-2.amazonaws.com/CLpZwH1e3hd3F1bIXisc6u7GnDg.png)

- **RESTful API を使用する場合**

    次の例では、AWS us-west-2 に 1つのプライマリクラスター、AWS eu-west-1 に 1つのセカンダリクラスターをデプロイするグローバルクラスターを作成します。API の詳細については、[Create Global Cluster](/reference/restful/create-global-cluster-v2) を参照してください。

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

    出力例は以下のとおりです。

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

    グローバルクラスターを作成する際に、Query CU のオートスケーリングを設定し、プライマリクラスターとセカンダリクラスターでレプリカ数を個別に設定することもできます。以下に例を示します。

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
