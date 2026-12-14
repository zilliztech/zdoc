---
title: "Google Cloud KMS | クラウド"
slug: /gcp-kms
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Google Cloud Key Management Service（KMS）は、データの暗号化と署名に使用するキーを簡単に作成および管理できる、Google Cloud が管理するサービスです。 | クラウド"
type: origin
displayed_sidebar: default
token: cloud-gcp-kms
sidebar_label: "Google Cloud KMS"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/gcp-kms/source.md"

---

import Procedures from '@site/src/components/Procedures';

# Google Cloud KMS

Google Cloud Key Management Service（KMS）は、データの暗号化と署名に使用するキーを簡単に作成および管理できる、Google Cloud が管理するサービスです。

## 概要\{#overview}

Google Cloud KMS では、暗号化キーは **CryptoKey** として表され、特定の Google Cloud ロケーションにある**キーリング**に属します。Zilliz Cloud で CMEK を構成するときは、Zilliz Cloud がデータの暗号化に使用する CryptoKey を指定します。キーリングはキーを整理するためのものであり、それ自体は暗号化キーではありません。

通常、CryptoKey を使用して Zilliz Cloud クラスターのデータを直接暗号化することはありません。代わりに、CryptoKey を使用して暗号化ゾーンキー（EZK）を暗号化し、EZK を使用してデータ暗号化キー（DEK）を暗号化し、DEK を使用してデータを暗号化します。

![Cqi8wMUzHhKJD0bEzR2csNWAnNe](https://zdoc-images.s3.us-west-2.amazonaws.com/Cqi8wMUzHhKJD0bEzR2csNWAnNe.png)

暗号化の仕組みとその適用範囲の詳細については、[このセクション](./cmek#how-encryption-works)を参照してください。CMEK 機能の制限事項の詳細については、[このセクション](./cmek#limitations)を参照してください。CMEK 機能を使用するには、このページの手順に従ってください。

## 事前準備\{#before-you-start}

- このガイドに記載されているすべての Bash コマンドは、[Google Cloud Shell](https://shell.cloud.google.com/) で実行すること。

- キー管理コマンドを実行するための十分な権限を持っていること。

## Google Cloud CryptoKey を追加する\{#add-google-cloud-cryptokey}

各プロジェクトでは、KMS プロバイダーに関係なく、最大 **20** 個のキーを使用できます。Zilliz Cloud に Google Cloud CryptoKey を追加するには、既存のキーリングを使用するか、新しいキーリングを作成してその中に CryptoKey を作成します。

Google Cloud CryptoKey を追加するには、[Zilliz Cloud コンソール](https://cloud.zilliz.com/login)にログインし、左側のナビゲーションペインで **Network** > **CMEK** を選択し、該当する Google Cloud リージョンを持つプロジェクトのいずれかに移動して、**+ CMEK** をクリックし、**Add CMEK (Google Cloud KMS)** ダイアログボックスの手順に従って完了します。

<NextChannel action="include">

または、ダイアログボックスで **Prepare Service Account** をクリックする代わりに、[Prepare Customer Managed Encryption Key Authorization Materials](/reference/restful/prepare-customer-managed-encryption-key-authorization-materials-v2) API を呼び出して、専用のサービスアカウントとキーに付与する権限を取得することもできます。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys/authorizationMaterials" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "gcp-us-west1"
}'

# {
#     "code": 0,
#     "data": {
#         "googleCloudServiceAccount": "cmek-sa-xxxxxx@zilliz-cmek-xxxxxx.iam.gserviceaccount.com",
#         "gcpProjectId": "zilliz-cmek-xxxxxx",
#         "permission": [
#             "cloudkms.cryptoKeyVersions.useToEncrypt",
#             "cloudkms.cryptoKeyVersions.useToDecrypt",
#             "cloudkms.cryptoKeys.get"
#         ]
#     }
# }
```

この API は認可に必要な情報のみを準備します。キーリングと CryptoKey の作成は対象外であるため、キーを検証して登録する前に、`gcloud` またはコンソールのダイアログボックスで用意されたコマンドを使用して作成してください。

</NextChannel>

<Procedures>

1. リージョンを選択し、サービスアカウントを準備します。

    ![F1IIwn3g9hxwxBb9DHlcmJKunig](https://zdoc-images.s3.us-west-2.amazonaws.com/F1IIwn3g9hxwxBb9DHlcmJKunig.png)

    1. **Select the region** ステップのドロップダウンをクリックします。

    1. **Prepare a dedicated Google service account** ステップで **Prepare Service Account** をクリックします。

        Zilliz Cloud は、指定されたリージョンに短期間有効な認証情報を持つサービスアカウントを生成します。生成された **Service Account Email** の下に **Ready** と表示されたら、**Next** をクリックします。

1. Google Cloud KMS キーを作成します。

    ![HR1QwmmaCh3p6kbkS7IcvbDfnof](https://zdoc-images.s3.us-west-2.amazonaws.com/HR1QwmmaCh3p6kbkS7IcvbDfnof.png)

    1. 表示されているリージョンを確認し、**GCP Project ID**、**Protection level**、**Key ring name**、**Key name** を入力します。これらの項目で指定した値に応じて、以下のテンプレートに示すコマンドが変更されます。

        既存のキーリングがない場合は、**Key ring name** で指定した名前を使用してキーリングが作成されます。既存のキーリングを使用する場合は、**Use an existing key ring** を選択します。その場合は、指定したキーリングが実際に存在することを確認してください。

    1. 用意されたコマンドをコピーし、[Google Cloud Shell](https://shell.cloud.google.com/) で実行します。

    1. コマンドから返されたキーリソース名をコピーし、**Key resource name** に貼り付けます。

1. キーの権限を構成します。

    ![SVbaw9LdQhOFJNbOhfHcQ6jHnPf](https://zdoc-images.s3.us-west-2.amazonaws.com/SVbaw9LdQhOFJNbOhfHcQ6jHnPf.png)

    1. ダイアログボックスに表示されたコマンドをコピーし、[Google Cloud Shell](https://shell.cloud.google.com/) で実行します。

        これらのコマンドを実行すると、ステップ 1 で準備した Google Cloud サービスアカウントに必要なキー権限が関連付けられます。

    1. **Validate KMS Key** をクリックします。

    1. キーが検証されたら、**Add** をクリックしてキーを追加します。

</Procedures>

<NextChannel action="include">

または、**Validate KMS Key** と **Add** をクリックする代わりに、[Validate Customer Managed Encryption Key Configuration](/reference/restful/validate-customer-managed-encryption-key-configuration-v2) API と [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) API を実行することもできます。gcloud コマンドから返されたキーリソース名を `keyIdentifier` として使用し、上で準備したサービスアカウントを `externalCred` に指定します。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys/validate" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "gcp-us-west1",
    "keyIdentifier": "projects/my-gcp-project/locations/us-west1/keyRings/my-zilliz-cmek-ring/cryptoKeys/my-zilliz-cmek-key",
    "externalCred": {
        "gcpProjectId": "zilliz-cmek-xxxxxx",
        "serviceAccountEmail": "cmek-sa-xxxxxx@zilliz-cmek-xxxxxx.iam.gserviceaccount.com"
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

検証が成功したら、同じリクエストボディを [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) エンドポイントに送信してキーを追加します。

```bash
curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "gcp-us-west1",
    "keyIdentifier": "projects/my-gcp-project/locations/us-west1/keyRings/my-zilliz-cmek-ring/cryptoKeys/my-zilliz-cmek-key",
    "externalCred": {
        "gcpProjectId": "zilliz-cmek-xxxxxx",
        "serviceAccountEmail": "cmek-sa-xxxxxx@zilliz-cmek-xxxxxx.iam.gserviceaccount.com"
    }
}'

# {
#     "code": 0,
#     "data": {
#         "integrationId": "integ-xxxxxxxxxxxxxxxxxxx"
#     }
# }
```

</NextChannel>

## Google Cloud KMS キーを管理する\{#manage-google-cloud-kms-keys}

追加した Google Cloud KMS キーは、Zilliz Cloud コンソールで表示できます。

![JIOvwK1qghkys1b4drXcZUyFnCb](https://zdoc-images.s3.us-west-2.amazonaws.com/JIOvwK1qghkys1b4drXcZUyFnCb.png)

<Procedures>

1. 対象のプロジェクトを探します。

1. 左側のナビゲーションペインで **Security** > **CMEK** をクリックします。

1. Google Cloud **KMS** をクリックして、追加したキーを表示します。

1. （任意）**Remove** をクリックして、不要なキーを削除します。

</Procedures>

<NextChannel action="include">

または、追加したキーをプログラムから管理することもできます。次の `GET` リクエストは、対象のプロジェクトに追加されたすべての CryptoKey を一覧表示します。特定のキーの詳細については、その `integrationId` を指定して [Describe Customer Managed Encryption Key](/reference/restful/describe-customer-managed-encryption-key-v2) を呼び出してください。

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
#                 "regionId": "gcp-us-west1",
#                 "keyIdentifier": "projects/my-gcp-project/locations/us-west1/keyRings/my-zilliz-cmek-ring/cryptoKeys/my-zilliz-cmek-key",
#                 "externalCred": {
#                     "gcpProjectId": "zilliz-cmek-xxxxxx",
#                     "serviceAccountEmail": "cmek-sa-xxxxxx@zilliz-cmek-xxxxxx.iam.gserviceaccount.com"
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

キーが不要になったら、[Delete Customer Managed Encryption Key Configuration](/reference/restful/delete-customer-managed-encryption-key-configuration-v2) API を呼び出して削除することもできます。削除しても Zilliz Cloud からキーの登録が解除されるだけで、Google Cloud KMS のキーは削除されず、付与した権限も取り消されません。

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

</NextChannel>

Zilliz Cloud は 10 分ごとに、一覧表示されたキーの可用性をスキャンします。一覧表示された KMS キーのステータスに関するプロジェクトアラートを作成することもできます。詳細については、[プロジェクトアラートの管理](/docs/manage-project-alerts)を参照してください。

KMS キーが不要になったら、いずれのクラスターでも使用されていない場合に削除できます。

## Google Cloud KMS キーを使用する\{#use-google-cloud-kms-keys}

KMS キーを Zilliz Cloud に追加したら、そのキーを使用して暗号化されたクラスターを作成したり、クラスターをバックアップおよび復元したりできます。

### 暗号化されたクラスターを作成する\{#create-an-encrypted-cluster}

クラスターを作成するリージョンで利用可能な KMS キーを選択して、クラスターを暗号化できます。

![RGUrbElsSoc61JxikfWcoTCrnHe](https://zdoc-images.s3.us-west-2.amazonaws.com/rgurbelssoc61jxikfwcotcrnhe.png "RGUrbElsSoc61JxikfWcoTCrnHe")

KMS キーを追加したら、次のようにして暗号化されたクラスターを作成できます。

<Procedures>

1. **Choose Deployment Option** セクションで **Dedicated** をクリックします。

1. クラスターのクラウドプロバイダーとリージョンを選択します。

1. **Encryption at Rest with CMEK** を有効にし、既存の KMS キーを選択します。選択できるのは、作成するクラスターと同じリージョンにある KMS キーのみです。

1. 概要を確認してから、**Create Cluster** をクリックします。

    ![Iy8JbR19eoBQ4YxV1PjcLfUinl7](https://zdoc-images.s3.us-west-2.amazonaws.com/iy8jbr19eobq4yxv1pjclfuinl7.png "Iy8JbR19eoBQ4YxV1PjcLfUinl7")

    暗号化されたクラスターの **Overview** ページでは、上の図に示すように、クラスター名の右側にキーアイコンが表示されます。暗号化されたクラスターで作成されるすべてのコレクションは、デフォルトで暗号化されます。

</Procedures>

### 暗号化されたバックアップファイルから復元する\{#restore-from-an-encrypted-backup-file}

暗号化されたバックアップを新しいクラスターに復元する場合、Zilliz Cloud は復元前に、バックアップファイルに関連付けられた KMS キーを使用してデータを復号します。そのため、暗号化の有無にかかわらず、バックアップを新しいクラスターに復元できます。

![WaApbDlaYoywaMxxUMxcQLAOnDe](https://zdoc-images.s3.us-west-2.amazonaws.com/waapbdlayoywamxxumxcqlaonde.png "WaApbDlaYoywaMxxUMxcQLAOnDe")

暗号化されたバックアップからの復元手順は、**Encryption at Rest with CMEK** を有効にするかどうかを除き、通常の復元とほぼ同じです。

![V1QJb3SK1oGa11xLljhcxKQEnkc](https://zdoc-images.s3.us-west-2.amazonaws.com/v1qjb3sk1oga11xlljhcxkqenkc.png "V1QJb3SK1oGa11xLljhcxKQEnkc")

- このオプションを有効にすると、復元後に作成されるクラスターは、以下に示す KMS キーを使用して暗号化されます。

- このオプションを無効にすると、復元後に作成されるクラスターは暗号化されません。
