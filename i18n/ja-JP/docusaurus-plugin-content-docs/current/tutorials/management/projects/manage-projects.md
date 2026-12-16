---
title: "プロジェクトの管理 | Cloud"
slug: /manage-projects
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、プロジェクトは組織内の論理コンテナとして機能し、クラスター、ボリューム、関連リソースをグループ化します。プロジェクト内のすべてのリソースは、同じクラウドプロバイダーとリージョンを共有します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-projects
sidebar_label: "プロジェクト"
sidebar_position: 18
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-projects/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# プロジェクトの管理

Zilliz Cloud では、プロジェクトは組織内の論理的なコンテナとして機能し、クラスター、ボリューム、関連リソースをグループ化します。プロジェクト内のすべてのリソースは、同じクラウドプロバイダーとリージョンを共有します。

ビジネスのさまざまな側面に合わせて、複数のプロジェクトを作成できます。たとえば、会社がマルチメディア推薦サービスを提供している場合は、動画推薦用のプロジェクトと音楽推薦用のプロジェクトをそれぞれ作成できます。


このガイドでは、プロジェクトを管理する手順を説明します。


## プロジェクトの作成\{#create-a-project}

各組織には、`Default Project` という名前のデフォルトの **Enterprise** プロジェクトがあります。オンボーディング中にワークロードをデプロイするクラウドリージョンを選択すると、システムによってそのリージョンにこのデフォルトプロジェクトが自動的に作成されます。ワークロードとビジネスニーズに応じて、追加のプロジェクトを作成できます。プロジェクトを作成すると、自動的にそのプロジェクトの [Project Admin](./manage-platform-roles#predefined-project-roles) になります。

### 制限\{#limits}

- プロジェクトを作成するには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。

- 各組織には最大 100 件のプロジェクトを作成できます。

### 手順\{#procedures}

Zilliz Cloud のウェブコンソールまたは RESTful API を使用して、プロジェクトを作成できます。

- **RESTful API を使用する場合**

    次の例は、プロジェクトを作成する方法を示しています。詳細は、[Create Project](/reference/restful/create-project-v2) を参照してください。

    ```bash
    curl --request POST \
    --url "${BASE_URL}/v2/projects" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Request-Timeout: 5" \
    --header "Content-Type: application/json" \
    -d '{
        "projectName": "My Project",
        "plan": "Enterprise",
        "regionIds": [
            "aws-us-east-1"
        ],
        "description": "A project for organizing clusters and resources."
    }'
    ```

    出力例は以下の通りです。

    ```bash
    {
        "code": 0,
        "data": {
            "projectId": "proj-x"
        }
    }
    ```

- **ウェブコンソールを使用する場合**

    次のデモは、Zilliz Cloud のウェブコンソールでプロジェクトを作成する方法を示しています。

    <Supademo id="cmhivxhnz5zctfatifx1jw34l" title=""  />

    <Procedures>

    1. 対象の組織に移動します。左側のナビゲーションで **Projects** をクリックします。

    1. **+ Project** をクリックします。

    1. プロジェクトの設定を構成します。

        次の表では、プロジェクトの作成時に使用する各パラメーターについて説明します。

        | **パラメーター** | **説明** |
        | --- | --- |
        | Plan | ニーズに最適なプロジェクトプランを選択します。プランによって、利用可能な機能と請求が決まります。料金、プランの違い、適切なプランの選び方の詳細は、[Detailed Plan Comparison](./select-zilliz-cloud-service-plans) を参照してください。 |
        | Name | 作成するプロジェクトの名前を入力します。 |
        | 説明（任意） | 作成するプロジェクトの説明を入力します。最大 255 文字です。 |
        | リージョン | ワークロードをデプロイするクラウドリージョンを選択します。プロジェクト内のすべてのリソース（クラスター、ボリュームなど）はこのリージョンにデプロイされます。プロジェクトの作成後、リージョンは変更できません。利用可能なリージョンについては、[Cloud Providers & Regions](./cloud-providers-and-regions) を参照してください。 |
        | マルチリージョン（任意） | **Business Critical** プロジェクトでのみ使用できます。有効にすると、同じプロジェクト内の複数のクラウドリージョンにリソースをデプロイできます。[Global クラスター Explained](./global-cluster-explained) 機能を使用する予定の場合は必須です。マルチリージョンは、プロジェクトの作成後に有効にすることもできます。 |

    </Procedures>

## プロジェクトへのリージョン追加\{#add-project-regions}

アプリケーションがさまざまな地域のユーザーにサービスを提供する場合は、プロジェクトにリージョンを追加して、ユーザーに近い場所にクラスターをデプロイし、レイテンシを短縮できます。マルチリージョンプロジェクトは、[Global クラスター](./global-cluster-explained) を使用する場合にも必要です。

- **RESTful API を使用する場合**

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"

    curl --request POST \
         --url "${BASE_URL}/v2/projects/proj-a0195d6acacaf2bb985173/regions" \
         --header "Authorization: Bearer ${TOKEN}" \
         --header "Accept: application/json" \
         --header "Content-Type: application/json" \
         --data-raw '{
            "regions": ["gcp-us-west1"]
          }'
    ```

    出力例は以下の通りです。

    ```bash
    {
      "code": 0,
      "data": {
        "projectId": "proj-a0195d6acacaf2bb985173",
        "regions": ["aws-us-west-2", "gcp-us-west1"]
      }
    }
    ```

- **ウェブコンソールを使用する場合**

    ![Add Region、Remove Region、Edit Details、Delete を含むプロジェクトカードのアクションメニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-a-project-card-with-add-region-remove-region-edit-details-and-delete.png "Add Region、Remove Region、Edit Details、Delete を含むプロジェクトカードのアクションメニュー")

    <Procedures>

    1. 左側のナビゲーションペインで **Projects** をクリックします。

    1. **Actions** の下にある **...** をクリックします。

    1. **Add region** をクリックします。

    1. 追加するリージョンを選択します。

        ![現在のリージョンと追加可能なリージョンを一覧表示する Add Region ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/add-region-dialog-listing-current-regions-and-the-available-regions-to-add.png "現在のリージョンと追加可能なリージョンを一覧表示する Add Region ダイアログ")

    1. **Save** をクリックします。

    </Procedures>

## プロジェクトからのリージョン削除\{#delete-project-regions}

マルチリージョンプロジェクトからリージョンを削除できます。

- **RESTful API を使用する場合**

    ```bash
    curl -i --request DELETE \
        --url "${BASE_URL}/v2/projects/proj-a0195d6acacaf2bb985173/regions/gcp-us-west1" \
        --header "Authorization: Bearer ${TOKEN}" \
        --header "accept: application/json"
    ```

    出力例は以下の通りです。

    ```bash
    {
      "code": 0,
      "data": ["aws-us-west-2"]
    }
    ```

- **ウェブコンソールを使用する場合**

    ![Remove Region が強調表示されたプロジェクトカードのアクションメニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/actions-menu-of-a-project-card-with-remove-region-highlighted.png "Remove Region が強調表示されたプロジェクトカードのアクションメニュー")

    <Procedures>

    1. 左側のナビゲーションペインで **Projects** をクリックします。

    1. **Actions** の下にある **...** をクリックします。

    1. **Remove region** をクリックします。

    1. 削除するリージョンを選択します。

        ![リージョンセレクターと Remove ボタンを含む Remove Region ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/remove-region-dialog-with-the-region-selector-and-the-remove-button.png "リージョンセレクターと Remove ボタンを含む Remove Region ダイアログ")

    1. **Remove** をクリックします。

    </Procedures>

## プロジェクトのアップグレード\{#upgrade-a-project}

高度な機能を利用するには、既存のプロジェクトのプランをアップグレードできます。

プロジェクトをアップグレードすると、プロジェクト内のすべてのクラスターもアップグレードされます。

プロジェクトを **Business Critical** または **BYOC** プランにアップグレードする必要がある場合は、[お問い合わせください](http://support.zilliz.com)。

- **RESTful API を使用する場合**

    次のデモは、プロジェクトのプランを Standard から Enterprise にアップグレードする方法を示しています。詳細は、[Upgrade Project](/reference/restful/upgrade-project-v2) を参照してください。

    ```bash
    export TOKEN="YOUR_API_KEY"
    export projectId="proj-xx"

    curl --request PATCH \
    --url "${BASE_URL}/v2/projects/${projectId}/plan" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json" \
    -d '{
        "plan": "Enterprise"
    }'
    ```

    出力例は以下の通りです。

    ```bash
    {
        "code": 0,
        "data": {
            "projectId": "proj-x"
        }
    }
    ```

- **ウェブコンソールを使用する場合**

    次のデモは、プロジェクトのプランを **Standard** から **Enterprise** にアップグレードする方法を示しています。

    <Supademo id="cmur1bl9j0u2iqm0p6hr5sr2h" title=""  />

    <Procedures>

    1. 対象のプロジェクトに移動します。

    1. 上部のプロジェクトセレクターをクリックします。

    1. **Upgrade Project** をクリックします。

    1. プランを選択し、**Upgrade** をクリックします。

    </Procedures>


## すべてのプロジェクトの表示\{#view-all-projects}

組織内で権限のスコープ内にあるすべてのプロジェクトの一覧を表示できます。

- **RESTful API を使用する場合**

    次の例は、現在の組織内のすべてのプロジェクトを一覧表示する方法を示しています。詳細は、[List Projects](/reference/restful/list-projects-v2) を参照してください。

    ```bash
    export TOKEN="YOUR_API_KEY"

    curl --request GET \
    --url "${BASE_URL}/v2/projects" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Accept: application/json" \
    --header "Content-Type: application/json"
    ```

    出力例は以下の通りです。

    ```bash
    {
        "code": 0,
        "data": [
            {
                "projectName": "Default Project",
                "projectId": "proj-xxxxxxxxxxxxxxxxxxxxxxx",
                "regionIds": [
                    "aws-us-east-1"
                ],
                "instanceCount": 2,
                "createTime": "2023-08-16T07:34:06Z",
                "plan": "Enterprise",
                "orgType": "SAAS",
                "description": "A project for organizing clusters and resources."
            }
        ]
    }
    ```

- **ウェブコンソールを使用する場合**

    ![各プロジェクトのプラン、リージョン、クラスター数を示す Projects ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/projects-page-with-each-projects-plan-regions-and-cluster-count.png "Projects page with each project's plan, regions, and クラスター count")

    <Procedures>

    1. 左側のナビゲーションペインで **Projects** をクリックします。

    1. すべてのプロジェクトの一覧を表示します。

    </Procedures>

## プロジェクトの詳細表示\{#view-project-details}

特定のプロジェクトの詳細も確認できます。

- **RESTful API を使用する場合**

    次の例は、プロジェクト `proj-xxxxxxxxxxxxxxx` の詳細を示しています。詳細は、[Describe Project](/reference/restful/describe-project-v2) を参照してください。

    ```bash
    export TOKEN="YOUR_API_KEY"
    export projectId="proj-xx"

    curl --request GET \
    --url "${BASE_URL}/v2/projects/${projectId}" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json"
    ```

    出力例は以下の通りです。

    ```json
    {
        "code": 0,
        "data": {
            "projectId": "proj-x",
            "projectName": "My Project",
            "regionIds": [
                "aws-us-east-1"
            ],
            "instanceCount": 2,
            "createTime": "2023-08-16T07:34:06Z",
            "plan": "Enterprise",
            "orgType": "SAAS",
            "description": "A project for organizing clusters and resources."
        }
    }
    ```

- **ウェブコンソールを使用する場合**

    **Projects** ページで、プロジェクト名、プラン、作成日時、プロジェクト内のクラスター数を確認できます。さらに、特定のプロジェクトをクリックすると、そのクラスターを表示できます。

    ![クラスター一覧を含むプロジェクトの Serving クラスター ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/serving-clusters-page-of-a-project-with-its-cluster-list.png "クラスター一覧を含むプロジェクトの Serving クラスター ページ")

## プロジェクトの詳細編集\{#edit-project-details}

プロジェクトの名前を変更したり、プロジェクトの説明を編集したりするには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。プロジェクトの詳細は、ウェブコンソールで編集できます。

<Supademo id="cmhiwa69y5zk2fatiw4ou24k6" title=""  />

<Procedures>

1. 対象のプロジェクトを見つけます。

1. **Actions** 列の **...** をクリックします。

1. **Edit Details** を選択します。

1. プロジェクトの新しい名前または説明を入力します。

1. **Save** をクリックします。

</Procedures>

## プロジェクトの削除\{#delete-a-project}

プロジェクトを削除するには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。


プロジェクトを削除する前に、プロジェクト内のすべての [クラスター](./manage-cluster#drop) と [ボリューム](./managed-volume) を削除する必要があります。



プロジェクトを削除すると、関連するすべてのデータとリソースも元に戻せない形で削除されます。

ウェブコンソールを使用してプロジェクトを削除できます。

<Supademo id="cmhiwf80b5zoufatic4p14w7m" title=""  />

<Procedures>

1. 対象のプロジェクトを見つけます。

1. **Actions** 列の **...** をクリックします。

1. **Delete** を選択します。

1. 確認のためプロジェクト名を入力します。

1. **Delete** をクリックします。

</Procedures>

## FAQ\{#faq}

**プロジェクトプランをダウングレードできますか？**

プランの直接ダウングレードはサポートされていません。より下位のプランに切り替えるには、目的のプランで新しいプロジェクトを作成し、そこへ[データを移行](./offline-migration)してください。
