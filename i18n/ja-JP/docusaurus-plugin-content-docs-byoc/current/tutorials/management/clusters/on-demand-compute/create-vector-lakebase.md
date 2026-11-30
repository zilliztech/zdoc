---
title: "コンピュートクラスターを作成する | BYOC"
slug: /create-vector-lakebase
sidebar_label: "コンピュートクラスターを作成する"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ベクトル Lakebase は、ベクトル Lakebase の検索およびクエリのワークロードにコンピューティングリソースを提供します。リクエストが到着すると起動し、アイドル状態になるとゼロまでスケールバックするため、バッチ検索、検証、探索、および常時稼働のサービスを必要としないワークロードに適しています。 | BYOC"
type: origin
token: RoxawNJhki1vXXkFsEEc7laMnxe
sidebar_position: 1
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Supademo from '@site/src/components/Supademo';

import Procedures from '@site/src/components/Procedures';

# コンピュートクラスターを作成する

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Enterprise プラン以上でのみ利用できます。

</FeatureNote>

ベクトル Lakebase は、ベクトル Lakebase の検索およびクエリのワークロードにコンピューティングリソースを提供します。リクエストが到着すると起動し、アイドル状態になるとゼロまでスケールバックするため、バッチ検索、検証、探索、および常時稼働のサービスを必要としないワークロードに適しています。

## 事前準備\{#prerequisites}

コンピュートクラスターを作成する前に、以下を満たしていることを確認してください。

- 対象プロジェクトで **Project Admin** であること。ロールと権限の詳細については、[プラットフォームロールの管理](./manage-platform-roles#predefined-project-roles) を参照してください。

- ベクトル Lakebase を作成するプロジェクトの ID を保有していること。

- プロジェクト内のリソースを管理する権限を持つ API キーを保有していること。

- プロジェクトがベクトル Lakebase と同じリージョンにあること。現在サポートされているリージョンは `aws-us-west-2` であること。

## 制限事項\{#limitations}

| 制限 | 説明 |
| --- | --- |
| プロジェクトタイプ | コンピュートクラスターは Enterprise プロジェクトでのみ利用できます。 |
| リージョン | 現在、コンピュートクラスターは AWS us-west-2 でのみ作成できます。 |
| 権限 | コンピュートクラスターを管理するには、Project Admin である必要があります。 |
| クラスター数 | 各プロジェクトには最大 20 個のコンピュートクラスターを作成できます。 |
| データ量 | ベクトル Lakebase は、8 CU ごとに最大 3 TB の生データをクエリできます。この制限を超えるクエリはエラーを返します。 |
| <NextChannel action="include">Milvus バージョン</NextChannel> | <NextChannel action="include">ベクトル Lakebase では、Milvus バージョンの選択はサポートされていません。</NextChannel> |

## コンピュートクラスターを作成する\{#create-a-compute-cluster}

コンピュートクラスターは、Zilliz Cloud コンソールから、または RESTful API を呼び出すことで作成できます。

### RESTful API を使用する\{#via-restful-api}

次の例では、コンピュートクラスターを作成します。詳細については、[Create ベクトル Lakebase](https://docs-test.cloud-uat3.zilliz.com/reference/restful/create-on-demand-cluster-v2) を参照してください。

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "${BASE_URL}/v2/clusters/createOnDemandCluster" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Request-Timeout: 5" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxxxxxxxxxxxxxxx",
    "regionId": "aws-us-west-2",
    "clusterName": "my-on-demand",
    "cuSize": 8,
    "autoSuspend": 60,
    "description": "A cluster for vector search workloads."
}'
```

次の表でパラメーターについて説明します。

| パラメーター | 説明 |
| --- | --- |
| `projectId` | ベクトル Lakebase を作成するプロジェクトの ID です。 |
| `regionId` | ベクトル Lakebase をデプロイするリージョンです。リージョンはプロジェクトのリージョンと一致する必要があります。現在は、`aws-us-west-2` を使用してください。 |
| `clusterName` | 作成するベクトル Lakebase の名前です。 |
| `cuSize` | 割り当てるクエリ CU の数です。クラスターはワークロードに基づいてゼロからこの値まで自動的にスケールします。最小値は 8 CU、最大値は 256 CU で、値は 8 ずつ増加します。この値は作成後に固定され、変更できません。 |
| `autoSuspend` | クラスターが自動的にサスペンドするまでのアイドルタイムアウト（秒）です。この期間内にリクエストを受信しない場合、クラスターはサスペンドし、コンピューティングコストの発生を停止します。最小値は 60 秒で、デフォルトは 60 秒です。 |
| `description`（任意） | 作成するベクトル Lakebase の説明です。最大 255 文字です。 |

出力例は以下の通りです。

```json
{
    "code": 0,
    "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "prompt": "Successfully submitted. The on-demand cluster is being created. Use the Describe On-Demand Cluster API to check its creation progress and status. Once the cluster status is RUNNING, use your API key to access the on-demand cluster."
    }
}
```

### Web コンソールを使用する\{#via-web-console}

<Supademo id="cmo9gv84436szl2dy975hyhsh" title=""  />

<Procedures>

1. Zilliz Cloud コンソールで、対象のプロジェクトを開きます。

1. **ベクトル Lakebase > Compute** に移動します。

1. **+ Compute** をクリックします。

1. クラスター設定を構成します。

    | パラメーター | 説明 |
    | --- | --- |
    | クラスター Name | 作成するベクトル Lakebase の名前です。 |
    | クラスター Description | 作成するベクトル Lakebase の説明です。最大 255 文字です。 |
    | Query CU | 割り当てるクエリ CU の数です。クラスターはゼロからこの値まで自動的にスケールします。最小値は 8 CU、最大値は 256 CU で、値は 8 ずつ増加します。この値は作成後に固定され、変更できません。 |
    | Auto suspend | クラスターが自動的にサスペンドするまでのアイドル時間（秒）です。デフォルトは 1 分です。 |

1. **Create** をクリックします。

</Procedures>

## 次のステップ\{#next-steps}

クラスターの作成後、ベクトル Lakebase 検索用のプロジェクトエンドポイントに接続する際にクラスター ID を使用します。詳細については、[ベクトル Lakebase 検索用の接続](./connect-for-vector-lakebase) を参照してください。

ベクトル Lakebase の一覧表示、検査、または削除については、[ベクトル Lakebase の管理](./manage-vector-lakebase) を参照してください。
