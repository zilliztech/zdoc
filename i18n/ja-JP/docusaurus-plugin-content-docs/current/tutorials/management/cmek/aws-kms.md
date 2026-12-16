---
title: "AWS KMS | Cloud"
slug: /aws-kms
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "AWS Key Management Service（KMS）は、データの暗号化と署名に使用するキーを簡単に作成、管理できる AWS マネージドサービスです。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-aws-kms
sidebar_label: "AWS KMS"
sidebar_position: 21
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/aws-kms/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# AWS KMS

AWS Key Management Service（KMS）は、データの暗号化と署名に使用するキーを簡単に作成、管理できる AWS マネージドサービスです。

## 概要\{#overview}

通常、Zilliz Cloud クラスター内のデータを暗号化するために KMS キーを使用することはありません。代わりに、KMS キーを使用して暗号化ゾーンキー（EZK）を暗号化し、EZK を使用してデータ暗号化キー（DEK）を暗号化し、DEK を使用してデータを暗号化します。

![YJRcwu5BLhm8Hub1eiZcDiIdnDh](https://zdoc-images.s3.us-west-2.amazonaws.com/YJRcwu5BLhm8Hub1eiZcDiIdnDh.png)

暗号化の仕組みと適用範囲の詳細については、[このセクション](./cmek#how-encryption-works) を参照してください。CMEK 機能の制限の詳細については、[このセクション](./cmek#limitations) を参照してください。CMEK 機能を使用するには、このページの手順に従ってください。

## 事前準備\{#before-you-start}

- AWS CLI がインストールされているか、AWS CloudShell にアクセスできること。

    詳細については、[このページ](https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-getting-started.html) を参照してください。

- キー管理コマンドを実行するのに十分な権限を持っていること。

## KMS キーを追加する\{#add-a-kms-key}

各プロジェクトでは、KMS プロバイダーに関係なく、最大 **20** 個のキーを追加できます。既存の KMS キーを追加するか、Zilliz Cloud コンソールの指示に従って KMS キーを作成し、Zilliz Cloud に追加できます。


## 手順\{#procedures}

AWS KMS キーを追加するには、[Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインし、左側のナビゲーションパネルで **Security** > **CMEK** を選択し、該当する AWS リージョンを持つプロジェクトのいずれかに移動し、**+ CMEK** をクリックして、**Add CMEK (AWS KMS)** ダイアログボックスの手順に従い、処理を完了します。

開始する前に、手順で使用する IAM ロールを決定する必要があります。Zilliz Cloud を使用して KMS キーを追加すると、使用可能な IAM ロールが Zilliz Cloud に一覧表示されます。**Existing IAM Role** タブの **Select AWS IAM Role** ステップのドロップダウンリストを確認し、必要な IAM ロールが表示されているかを判断してください。

- 表示されている場合は、[既存のロールを使用して KMS キーを追加する](./aws-kms#add-a-kms-key-using-an-existing-role) に進みます。

- 表示されていない場合は、[新しいロールを使用して KMS キーを追加する](./aws-kms#add-a-kms-key-using-a-new-role) に進みます。

### 既存のロールを使用して KMS キーを追加する\{#add-a-kms-key-using-an-existing-role}

**Existing IAM Role** タブの **Select AWS IAM Role** のドロップダウンリストに必要な IAM ロールが含まれている場合は、このセクションの手順に従ってください。

<Procedures>

1. **Select AWS IAM Role** ステップでドロップダウンをクリックし、IAM ロールを選択して、**Next** をクリックします。

    ![O6IxwU89jhUTHDbShkfcHzZFn00](https://zdoc-images.s3.us-west-2.amazonaws.com/O6IxwU89jhUTHDbShkfcHzZFn00.png)

1. KMS キーを追加します。

    ![ENW6wuQVlhaRntbKYDDcrdegnNL](https://zdoc-images.s3.us-west-2.amazonaws.com/ENW6wuQVlhaRntbKYDDcrdegnNL.png)

    1. ステップ 1 で対象リージョンを選択します。

    1. **（任意）** ステップ 2 のコマンドをコピーし、AWS CloudShell で実行します。

        このステップは任意です。指定した IAM ロールで KMS キーをすでに作成している場合は、このステップをスキップして次に進むことができます。これは、マルチリージョンのレプリカキーを追加する場合に便利です。

        <Admonition type="info" title="Notes">

        暗号化された Zilliz Cloud クラスターをあるクラウドリージョンから別のリージョンにバックアップした後、対象リージョンでバックアップを復号するには、元のクラスターを暗号化したのと同じキーを使用する必要があります。

        この場合、キーをバックアップをホストするリージョンにレプリケートし、既存の IAM ロールを使用して Zilliz Cloud に送信できます。

        マルチリージョンのレプリカキーの作成の詳細については、AWS ドキュメントの[このページ](https://docs.aws.amazon.com/kms/latest/developerguide/multi-region-keys-replicate.html) を参照してください。

        </Admonition>

    1. コピーした KMS キー ARN を次の場所に貼り付けます：

        - [AWS コンソール](https://console.aws.amazon.com/iam/home#/roles) 上の IAM ロールのポリシー。

            ロール一覧でロールの名前をクリックし、**Permissions** タブでロールポリシーを見つけ、コピーした KMS キーを `Resource` ノードに追加します。

            ```json
            {
                    "Version": "2012-10-17",
                    "Statement": [
                            {
                                    "Effect": "Allow",
                                    "Action": [
                                            "kms:Decrypt",
                                            "kms:Encrypt",
                                            "kms:DescribeKey"
                                    ],
                                    "Resource": [
                                            // highlight-start
                                            "arn:aws:kms:us-west-2:xxxx:key/mrk-...",
                                            "PASTE-THE-COPIED-KEY-ARN-HERE"
                                            // highlight-end
                                    ]
                            }
                    ]
            }
            ```

        - Zilliz Cloud の上記ダイアログボックスのステップ 3。

    1. ダイアログボックスの下部にある **Validate KMS Key** をクリックします。

    1. 検証が成功したら、**Add** をクリックします。

</Procedures>

または、ダイアログボックスで **Validate KMS Key** と **Add** をクリックする代わりに、[Validate Customer Managed Encryption Key Configuration](/reference/restful/validate-customer-managed-encryption-key-configuration-v2) および [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) API を実行できます。次の `POST` リクエストは、キーを登録せずに、IAM ロール、キーのメタデータ、キーの有効状態を検証します。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys/validate" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "aws-us-west-2",
    "keyIdentifier": "arn:aws:kms:us-west-2:111122223333:key/1234abcd-12ab-34cd-56ef-1234567890ab",
    "externalCred": {
        "roleArn": "arn:aws:iam::111122223333:role/my-zilliz-cmek-role",
        "externalId": "af5e7b2c-3d4e-4f5a-8b9c-0d1e2f3a4b5c"
    }
}'

# {
#     "code": 0,
#     "data": {
#         "success": true,
#         "message": ""
#     }
# }
```

検証が成功したら、同じリクエスト本文を [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) エンドポイントに送信してキーを追加します：

```bash
curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "aws-us-west-2",
    "keyIdentifier": "arn:aws:kms:us-west-2:111122223333:key/1234abcd-12ab-34cd-56ef-1234567890ab",
    "externalCred": {
        "roleArn": "arn:aws:iam::111122223333:role/my-zilliz-cmek-role",
        "externalId": "af5e7b2c-3d4e-4f5a-8b9c-0d1e2f3a4b5c"
    }
}'

# {
#     "code": 0,
#     "data": {
#         "integrationId": "integ-xxxxxxxxxxxxxxxxxxx"
#     }
# }
```

### 新しいロールを使用して KMS キーを追加する\{#add-a-kms-key-using-a-new-role}

**Existing IAM Role** タブの **Select AWS IAM Role** のドロップダウンリストに必要な IAM ロールが含まれていない場合は、このセクションの手順に従ってください。

<Procedures>

1. **New IAM Role** をクリックします。

1. IAM ロールを作成し、その信頼ポリシーに Zilliz Cloud を追加します。

    Zilliz Cloud に一覧表示されている IAM ロールがまだない場合は、IAM ロールを作成します。これには、AWS CloudShell でコマンドを実行する必要があります。

    <Supademo id="cmkxdx3yy00txru0hopj1eiwg" title=""  />

    1. Zilliz Cloud コンソールから信頼ポリシーのファイル名をコピーし、AWS CloudShell で `vi` コマンドを実行して信頼ポリシーファイルを作成します。

        ```bash
        vi role-trust-policy.json
        ```

    1. **I** を押して挿入モードに入ります。

    1. **Step 1** の信頼ポリシー JSON をコピーし、ターミナルに貼り付けます。

    1. **ESC** を押し、`:wq` を入力して JSON ファイルを保存します。

    1. **Step 2** で作成するロールの名前を入力します。

    1. **Step 3** のコマンドをコピーし、ターミナルに貼り付けます。

    1. **Enter** を押してコマンドを実行します。

    1. コマンド出力でロールの ARN をコピーし、**Step 4** のテキストボックスに貼り付けます。

    1. **Next** をクリックします。

1. KMS キーを作成します。

    <Supademo id="cmkxdwufl000isl0i5nfkxzvy" title=""  />

    1. **Step 1** でクラウドリージョンを選択します。

    1. **Step 2** のコマンドをコピーし、ターミナルに貼り付けます。

    1. **Enter** を押してコマンドを実行します。

    1. コマンド出力でキーの ARN をコピーし、**Step 3** のテキストボックスに貼り付けます。

    1. **Next** をクリックします。

1. KMS キーを IAM ロールに関連付けます。

    <Supademo id="cmkxdx8eu00szs50igvo0f2ti" title=""  />

    1. **Step 1** で、必要なロールポリシー JSON ファイルを作成するために `vi` コマンドを実行します。

    1. ステップ 2 のコマンドをコピーし、ターミナルに貼り付けます。

    1. **Enter** を押してコマンドを実行します。

    1. コマンドが実行されたら、ダイアログボックスの下部にある **Validate KMS Key** をクリックします。

    1. 検証が成功したら、**Add** をクリックします。

</Procedures>

または、ダイアログボックスからコピーする代わりに、[Prepare Customer Managed Encryption Key Authorization Materials](/reference/restful/prepare-customer-managed-encryption-key-authorization-materials-v2) API を呼び出して、信頼ポリシー、IAM 権限ポリシー、プロジェクトの External ID を取得できます。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys/authorizationMaterials" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "aws-us-west-2"
}'

# {
#     "code": 0,
#     "data": {
#         "zillizAccount": "arn:aws:iam::555555555555:root",
#         "externalId": "af5e7b2c-3d4e-4f5a-8b9c-0d1e2f3a4b5c",
#         "trustPolicy": "{\"Version\":\"2012-10-17\",\"Statement\":[...]}",
#         "iamPolicy": "{\"Version\":\"2012-10-17\",\"Statement\":[...]}"
#     }
# }
```

この API は認可マテリアルのみを返します。IAM ロールや KMS キーは作成しません。返された信頼ポリシーで IAM ロールを作成し、返された IAM ポリシーをそのロールにアタッチし、そのポリシーの対象となる KMS キーを作成または再利用した後、[既存のロールを使用して KMS キーを追加する](./aws-kms#add-a-kms-key-using-an-existing-role) の説明に従って、RESTful API でキーを検証して追加できます。



<Admonition type="info" title="Notes">

KMS キーを使用して Zilliz Cloud クラスターを暗号化すると、クラスターは 10 分ごとにキーの可用性を確認します。クラスターでキーを利用できるようになるのは、キーが利用可能であることを検出した後だけです。

</Admonition>

## AWS KMS キーを管理する\{#manage-aws-kms-keys}

Zilliz Cloud コンソールで追加済みの AWS KMS キーを表示できます。

![S3NKwZYR7hj6ocbkpIQcB66Unyg](https://zdoc-images.s3.us-west-2.amazonaws.com/S3NKwZYR7hj6ocbkpIQcB66Unyg.png)

<Procedures>

1. 対象のプロジェクトを見つけます。

1. 左側のナビゲーションパネルで **Security** > **CMEK** をクリックします。

1. **Amazon KMS** をクリックして、追加済みのキーを表示します。

1. （任意）**Remove** をクリックして、不要なキーを削除します。

</Procedures>

または、追加したキーをプログラムで管理できます。次の `GET` リクエストは、対象プロジェクトに追加されたすべての KMS キーを一覧表示します。特定のキーの詳細については、その `integrationId` を指定して [Describe Customer Managed Encryption Key](/reference/restful/describe-customer-managed-encryption-key-v2) を呼び出します。

```bash
export TOKEN="YOUR_API_KEY"

curl --request GET \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys?projectId=proj-xxxxxx&currentPage=1&pageSize=10" \
--header "Authorization: Bearer ${TOKEN}"

# {
#     "code": 0,
#     "data": {
#         "customerManagedEncryptionKeys": [
#             {
#                 "integrationId": "integ-xxxxxxxxxxxxxxxxxxx",
#                 "regionId": "aws-us-west-2",
#                 "keyIdentifier": "arn:aws:kms:us-west-2:111122223333:key/1234abcd-12ab-34cd-56ef-1234567890ab",
#                 "externalCred": {
#                     "roleArn": "arn:aws:iam::111122223333:role/my-zilliz-cmek-role",
#                     "externalId": "af5e7b2c-3d4e-4f5a-8b9c-0d1e2f3a4b5c"
#                 },
#                 "status": "AVAILABLE",
#                 "message": "",
#                 "createTime": "2026-01-15T08:00:00Z"
#             }
#         ],
#         "count": 1,
#         "currentPage": 1,
#         "pageSize": 10
#     }
# }
```

KMS キーが不要になった場合は、[Delete Customer Managed Encryption Key Configuration](/reference/restful/delete-customer-managed-encryption-key-configuration-v2) API を呼び出して削除することもできます。削除しても Zilliz Cloud からキーの登録が削除されるだけで、AWS KMS のキーは削除されず、IAM 権限も取り消されません。

```bash
export TOKEN="YOUR_API_KEY"
export INTEGRATION_ID="integ-xxxxxxxxxxxxxxxxxxx"

curl --request DELETE \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys/${INTEGRATION_ID}" \
--header "Authorization: Bearer ${TOKEN}"

# {
#     "code": 0,
#     "data": {
#         "integrationId": "integ-xxxxxxxxxxxxxxxxxxx"
#     }
# }
```


Zilliz Cloud は、一覧表示されたキーの可用性を 10 分ごとにスキャンします。一覧表示された KMS キーのステータスに関するプロジェクトアラートを作成することもできます。詳細については、[Manage Project Alerts](./manage-project-alerts#create-a-project-alert) を参照してください。


そのキーを使用しているクラスターがない場合は、KMS キーが不要になったときに削除できます。

## AWS KMS キーを使用する\{#use-aws-kms-keys}

KMS キーを Zilliz Cloud に追加すると、そのキーを使用して暗号化されたクラスターを作成し、それらのクラスターをバックアップおよび復元できます。

### 暗号化されたクラスターを作成する\{#create-an-encrypted-cluster}

クラスターを作成するリージョンで利用可能な KMS キーを選択して、クラスターを暗号化できます。

![RGUrbElsSoc61JxikfWcoTCrnHe](https://zdoc-images.s3.us-west-2.amazonaws.com/rgurbelssoc61jxikfwcotcrnhe.png "RGUrbElsSoc61JxikfWcoTCrnHe")

KMS キーを追加したら、次の手順で暗号化されたクラスターを作成できます：

<Procedures>

1. **Choose Deployment Option** セクションで **Dedicated** をクリックします。

1. クラスターのクラウドプロバイダーとリージョンを選択します。

1. **Encryption at Rest with CMEK** を有効にして、既存の KMS キーを選択します。作成するクラスターと同じリージョンにある KMS キーのみ選択できます。

1. 概要を確認し、**Create Cluster** をクリックします。

    ![Iy8JbR19eoBQ4YxV1PjcLfUinl7](https://zdoc-images.s3.us-west-2.amazonaws.com/iy8jbr19eobq4yxv1pjclfuinl7.png "Iy8JbR19eoBQ4YxV1PjcLfUinl7")

    暗号化されたクラスターの **Overview** ページでは、上の図に示すように、クラスター名の右側にキーアイコンが表示されます。暗号化されたクラスターで作成されたすべてのコレクションは、デフォルトで暗号化されます。

</Procedures>

### 暗号化されたバックアップファイルから復元する\{#restore-from-an-encrypted-backup-file}

暗号化されたバックアップを新しいクラスターに復元する場合、Zilliz Cloud はバックアップファイルに関連付けられた KMS キーを使用して、復元前にデータを復号します。そのため、暗号化を有効または無効にしてバックアップを新しいクラスターに復元できます。

![WaApbDlaYoywaMxxUMxcQLAOnDe](https://zdoc-images.s3.us-west-2.amazonaws.com/waapbdlayoywamxxumxcqlaonde.png "WaApbDlaYoywaMxxUMxcQLAOnDe")

暗号化されたバックアップからの復元手順は、**Encryption at Rest with CMEK** を有効にするかどうかを除き、通常の復元とほぼ同じです。

![V1QJb3SK1oGa11xLljhcxKQEnkc](https://zdoc-images.s3.us-west-2.amazonaws.com/v1qjb3sk1oga11xlljhcxkqenkc.png "V1QJb3SK1oGa11xLljhcxKQEnkc")

- このオプションを有効にすると、復元後に作成されるクラスターは、以下で指定する KMS キーを使用して暗号化されます。

- このオプションを無効にすると、復元後に作成されるクラスターは暗号化されません。
