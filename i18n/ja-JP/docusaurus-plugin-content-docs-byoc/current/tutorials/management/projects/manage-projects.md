---
title: "プロジェクトの管理 | BYOC"
slug: /manage-projects
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud では、プロジェクトは組織内の論理コンテナーとして機能し、クラスター、ボリューム、および関連リソースをグループ化します。プロジェクト内のすべてのリソースは、同じクラウドプロバイダーとリージョンを共有します。 | BYOC"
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

Zilliz Cloud では、プロジェクトは組織内の論理コンテナーとして機能し、クラスター、ボリューム、および関連リソースをグループ化します。プロジェクト内のすべてのリソースは、同じクラウドプロバイダーとリージョンを共有します。

ビジネスのさまざまな側面に合わせて、複数のプロジェクトを作成できます。たとえば、企業がマルチメディアレコメンデーションサービスを提供している場合、動画レコメンデーション用に 1 つのプロジェクトを、音楽レコメンデーション用にもう 1 つのプロジェクトを作成できます。


BYOC デプロイメントでは、各プロジェクトは 1 つのリージョン内の単一の Kubernetes クラスターにマッピングされます。クロスリージョン操作はサポートされていません。複数のリージョンで運用するには、別々の BYOC プロジェクトを作成します。


このガイドでは、プロジェクトを管理する手順を説明します。


## すべてのプロジェクトを表示する\{#view-all-projects}

組織内で、アクセス権の範囲内にあるすべてのプロジェクトの一覧を表示できます。

- **RESTful API を使用する場合**

    次の例では、現在の組織内のすべてのプロジェクトを一覧表示する方法を示します。詳細については、[List Projects](/reference/restful/list-projects-v2) を参照してください。

    ```bash
    export TOKEN="YOUR_API_KEY"

    curl --request GET \
    --url "${BASE_URL}/v2/projects" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Accept: application/json" \
    --header "Content-Type: application/json"
    ```

    以下は出力例です。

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

- **Web コンソールを使用する場合**

    ![プロジェクトごとのプラン、リージョン、クラスター数が表示された Projects ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/projects-page-with-each-projects-plan-regions-and-cluster-count.png "Projects page with each project's plan, regions, and クラスター count")

    <Procedures>

    1. 左側のナビゲーションペインで **Projects** をクリックします。

    1. すべてのプロジェクトの一覧を表示します。

    </Procedures>

## プロジェクトの詳細を表示する\{#view-project-details}

特定のプロジェクトの詳細も確認できます。

- **RESTful API を使用する場合**

    次の例は、プロジェクト `proj-xxxxxxxxxxxxxxx` の詳細を示しています。詳細については、[Describe Project](/reference/restful/describe-project-v2) を参照してください。

    ```bash
    export TOKEN="YOUR_API_KEY"
    export projectId="proj-xx"

    curl --request GET \
    --url "${BASE_URL}/v2/projects/${projectId}" \
    --header "Authorization: Bearer ${TOKEN}" \
    --header "Content-Type: application/json"
    ```

    以下は出力例です。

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

- **Web コンソールを使用する場合**

    **Projects** ページでは、プロジェクト名、プラン、作成日時、およびプロジェクト内のクラスター数を確認できます。さらに、特定のプロジェクトをクリックすると、そのクラスターを表示できます。

    ![クラスター一覧が表示されたプロジェクトの Serving クラスター ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/serving-clusters-page-of-a-project-with-its-cluster-list.png "クラスター一覧が表示されたプロジェクトの Serving クラスター ページ")

## プロジェクトの詳細を編集する\{#edit-project-details}

プロジェクトの名前を変更したり、プロジェクトの説明を編集したりするには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。プロジェクトの詳細は、Web コンソールで編集できます。

<Supademo id="cmhiwa69y5zk2fatiw4ou24k6" title=""  />

<Procedures>

1. 対象のプロジェクトを見つけます。

1. **Actions** 列の **...** をクリックします。

1. **Edit Details** を選択します。

1. プロジェクトの新しい名前または説明を入力します。

1. **Save** をクリックします。

</Procedures>

## プロジェクトを削除する\{#delete-a-project}

プロジェクトを削除するには、[Organization Owner](./manage-platform-roles#predefined-organization-roles) である必要があります。



プロジェクトを削除する前に、プロジェクト内のすべての [クラスター](./manage-cluster#drop) をドロップする必要があります。


プロジェクトが削除されると、それに関連するすべてのデータとリソースも不可逆的にクリーンアップされます。

プロジェクトは、Web コンソールで削除できます。

<Supademo id="cmhiwf80b5zoufatic4p14w7m" title=""  />

<Procedures>

1. 対象のプロジェクトを見つけます。

1. **Actions** 列の **...** をクリックします。

1. **Delete** を選択します。

1. 確認のため、プロジェクト名を入力します。

1. **Delete** をクリックします。

</Procedures>

## FAQ\{#faq}

**プロジェクトのプランをダウングレードできますか？**

プランの直接ダウングレードはサポートされていません。下位のプランに切り替えるには、目的のプランで新しいプロジェクトを作成し、データをそのプロジェクトに [移行](./offline-migration) してください。
