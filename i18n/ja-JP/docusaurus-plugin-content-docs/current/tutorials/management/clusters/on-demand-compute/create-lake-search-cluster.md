---
title: "Lake-Search クラスターを作成する | Cloud"
slug: /create-lake-search-cluster
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Lake-Search は、Lake-Search での検索とクエリワークロードにコンピュートリソースを提供します。リクエストが到着すると起動し、アイドル状態になるとゼロまでスケールバックするため、バッチ検索、検証、探索、常時稼働を必要としないワークロードに適しています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-lake-search-cluster
sidebar_label: "Lake-Search クラスターを作成する"
sidebar_position: 30
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-lake-search-cluster/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Lake-Search クラスターを作成する

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Enterprise プラン以上でのみ利用できます。

</FeatureNote>

Lake-Search は、Lake-Search での検索とクエリワークロードにコンピュートリソースを提供します。リクエストが到着すると起動し、アイドル状態になるとゼロまでスケールバックするため、バッチ検索、検証、探索、常時稼働を必要としないワークロードに適しています。

## 事前準備\{#prerequisites}

Lake-Search クラスターを作成する前に、以下を満たしていることを確認してください。


- 対象プロジェクトの **Project Admin** であること。ロールと権限の詳細については、[プラットフォームロールの管理](/docs/manage-platform-roles) を参照してください。



- Lake-Search を作成する対象プロジェクトの ID を保有していること。

- プロジェクト内のリソースを管理する権限を持つ API キーを保有していること。

- プロジェクトが Lake-Search と同じリージョンにあること。現在サポートされているリージョンは `aws-us-west-2` です。

## 制限事項\{#limitations}

| 制限 | 説明 |
| --- | --- |
| プロジェクトタイプ | Lake-Search クラスターは Enterprise プロジェクトでのみ利用できます。 |
| リージョン | 現在、Lake-Search クラスターは AWS us-west-2 でのみ作成できます。 |
| 権限 | Lake-Search クラスターを管理するには、Project Admin である必要があります。 |
| クラスター数 | 各プロジェクトは最大 20 個の Lake-Search クラスターを保持できます。 |
| データ量 | Lake-Search は、8 CU ごとに最大 3 TB の生データをクエリできます。この制限を超えるクエリはエラーを返します。 |
| Milvus バージョン | Lake-Search では、Milvus バージョンの選択はサポートされていません。 |

## Lake-Search クラスターを作成する\{#create-a-lake-search-cluster}

Lake-Search クラスターは、Zilliz Cloud コンソールから作成するか、RESTful API を呼び出して作成できます。

### RESTful API を使用する\{#via-restful-api}

次の例では、Lake-Search クラスターを作成します。詳細については、[Create Lake-Search](https://docs.zilliz.com/reference/restful/create-lake-search-cluster-v2) を参照してください。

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
    "clusterName": "my-lake-search",
    "cuSize": 8,
    "autoSuspend": 60,
    "description": "A cluster for vector search workloads."
}'
```

次の表ではパラメーターについて説明します。

| パラメーター | 説明 |
| --- | --- |
| `projectId` | Lake-Search を作成するプロジェクトの ID です。 |
| `regionId` | Lake-Search をデプロイするリージョンです。リージョンはプロジェクトのリージョンと一致する必要があります。現在は、`aws-us-west-2` を使用してください。 |
| `clusterName` | 作成する Lake-Search の名前です。 |
| `cuSize` | 割り当てるクエリ CU 数です。クラスターはワークロードに基づいてゼロとこの値の間で自動的にスケールします。最小値は 8 CU、最大値は 256 CU で、値は 8 刻みで増加します。この値は作成後に固定され、変更できません。 |
| `autoSuspend` | クラスターが自動的に一時停止するまでのアイドルタイムアウト（秒）です。この期間内にリクエストを受信しない場合、クラスターは一時停止し、コンピュートコストの発生を停止します。最小値は 60 秒で、デフォルトは 60 秒です。 |
| `description`（任意） | 作成する Lake-Search の説明です。最大 255 文字です。 |

以下は出力例です。

```json
{
    "code": 0,
    "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "prompt": "Successfully submitted. The Lake-Search cluster is being created. Use the Describe Lake-Search Cluster API to check its creation progress and status. Once the cluster status is RUNNING, use your API key to access the cluster."
    }
}
```

### Web コンソールを使用する\{#via-web-console}

<Supademo id="cmo9gv84436szl2dy975hyhsh" title=""  />

<Procedures>

1. Zilliz Cloud コンソールで、対象プロジェクトを開きます。

1. **Lake-Search > クラスター** に移動します。

1. **+ Compute** をクリックします。

1. クラスター設定を構成します。

    | パラメーター | 説明 |
    | --- | --- |
    | クラスター Name | 作成する Lake-Search の名前です。 |
    | クラスター Description | 作成する Lake-Search の説明です。最大 255 文字です。 |
    | Query CU | 割り当てるクエリ CU 数です。クラスターはゼロとこの値の間で自動的にスケールします。最小値は 8 CU、最大値は 256 CU で、値は 8 刻みで増加します。この値は作成後に固定され、変更できません。 |
    | Auto suspend | クラスターが自動的に一時停止するまでのアイドル時間（秒）です。デフォルトは 1 分です。 |

1. **Create** をクリックします。

</Procedures>

## 次のステップ\{#next-steps}

クラスターの作成後、Lake-Search での検索用のプロジェクトエンドポイントに接続する際に、クラスター ID を使用します。詳細については、[Connect for Search in Lake-Search](./connect-for-lake-search) を参照してください。

Lake-Search の一覧表示、検査、削除については、[Manage Lake-Search](./manage-lake-search-clusters) を参照してください。
