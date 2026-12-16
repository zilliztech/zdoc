---
title: "Microsoft Azure KMS | クラウド"
slug: /azure-kms
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Microsoft Azure Key Vault Service は Microsoft Azure が管理するサービスであり、データの暗号化と署名に使用するキーを簡単に作成および制御できるようにします。 | クラウド"
type: origin
displayed_sidebar: default
token: cloud-azure-kms
sidebar_label: "Microsoft Azure KMS"
sidebar_position: 73
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/azure-kms/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Microsoft Azure KMS

Microsoft Azure Key Vault Service は Microsoft Azure が管理するサービスであり、データの暗号化と署名に使用するキーを簡単に作成および制御できるようにします。

## 概要\{#overview}

一般的なケースでは、Zilliz Cloud クラスター内のデータを暗号化するために Azure Key Vault キーを使用しません。代わりに、キーを使用して暗号化ゾーンキー（EZK）を暗号化し、EZK を使用してデータ暗号化キー（DEK）を暗号化し、DEK を使用してデータを暗号化します。

![ZVyiwdgROhq7tfbmQFDccgdJnmb](https://zdoc-images.s3.us-west-2.amazonaws.com/ZVyiwdgROhq7tfbmQFDccgdJnmb.png)

暗号化の仕組みと適用範囲の詳細については、[このセクション](./cmek#how-encryption-works) を参照してください。CMEK 機能の制限の詳細については、[このセクション](./cmek#limitations) を参照してください。CMEK 機能を使用するには、このページの手順に従ってください。

## 事前準備\{#before-you-start}

- このガイドのすべての Bash コマンドは、[Azure Cloud Shell](https://learn.microsoft.com/en-us/azure/cloud-shell/overview) で実行します。

    詳細については、[Azure Cloud Shell の使用を開始する](https://learn.microsoft.com/en-us/azure/cloud-shell/quickstart) を参照してください。

- Zilliz Cloud でキー管理コマンドを実行するための十分な権限を持っていること。

## Azure Portal での準備\{#prepare-in-azure-portal}

クラスター内のデータ暗号化用に Zilliz Cloud CMEK を作成するには、登録済みの Microsoft Entra アプリケーションと Microsoft Azure キーコンテナーが必要です。このセクションでは、Azure Cloud Shell と Azure Portal でこれらを準備する方法を説明します。新しいリソースグループ、キーコンテナー、またはキーの作成は任意です。Azure RBAC 認可が有効な Premium キーコンテナーと、準拠した AES-256 oct-HSM キーが既にある場合は、それらを直接再利用できます。

<details>

<summary>詳細設定を表示するには、ここをクリックしてください。</summary>

### リソースグループを作成する\{#create-a-resource-group}

リソースグループは、Azure ソリューションの関連リソースを保持するコンテナーです。既存のものを使用することも、次のように作成することもできます。

![P1cAwgAO9hqnbUbdqAsc5GY2nLf](https://zdoc-images.s3.us-west-2.amazonaws.com/P1cAwgAO9hqnbUbdqAsc5GY2nLf.png)

<Procedures>

1. Azure Portal で [Create a resource group](https://portal.azure.com/#view/HubsExtension/ResourceGroupCreate.ReactView) ページを開きます。

1. ドロップダウンリストからサブスクリプションを選択し、リソースグループに名前を付けて、リージョンを選択します。

    リソースグループの場所は、Azure がリソースメタデータを保存する場所であるため、任意のリージョンを選択できます。

1. **Review + create** をクリックします。

</Procedures>

代わりに、次のシェルコマンドを実行することもできます。

```bash
# Define variables
RG_NAME="my-zilliz-cmek-rg"  # Change to your preferred name
LOCATION="eastus"          # Change to your preferred Azure region (e.g., westus2, chinanorth)

# Create the Resource Group
az group create \
  --name "$RG_NAME" \
  --location "$LOCATION"
```

後で使用するために、リソースグループ名を記録してください。

### Microsoft Entra アプリケーションを登録する\{#register-a-microsoft-entra-application}

Entra アプリケーションも、このユースケースでは認証情報を保持するために使用されるコンテナーです。既存のものを使用することも、次のように新しく作成することもできます。

![OAJYw3jkthDAQRbuxKicV34xnCe](https://zdoc-images.s3.us-west-2.amazonaws.com/OAJYw3jkthDAQRbuxKicV34xnCe.png)

<Procedures>

1. Azure Portal で [Register an application](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/CreateApplicationBlade/quickStartType~/null/isMSAApp~/false) ページを開きます。

1. アプリケーションに名前を付け、ドロップダウンリストからサポートされているアカウントの種類を選択します。

    ニーズに合ったオプションを見つけるには、**Help me choose** をクリックします。

1. **Register** をクリックします。

</Procedures>

代わりに、次のコマンドを実行してアプリを登録することもできます。

```bash
# Define the app name
APP_NAME="my-zilliz-cmek-entra-app" # Change to your preferred app name

# Create the App Registration
az ad app create --display-name "$APP_NAME"
```

### キーコンテナーを作成する\{#create-a-key-vault}

Azure Key Vault は、キー、シークレット、証明書を管理するためのクラウドサービスです。Azure RBAC 認可が有効な既存の Premium キーコンテナーを再利用することも、次のように新しいものを作成することもできます。

![WQmHw0X4IhAHOsbi9eNcZmalncb](https://zdoc-images.s3.us-west-2.amazonaws.com/WQmHw0X4IhAHOsbi9eNcZmalncb.png)

<Procedures>

1. Azure Portal で [Create a key vault](https://portal.azure.com/#view/Microsoft_Azure_KeyVault/CreateKeyVaultBlade) ページを開きます。

1. ドロップダウンリストから上記のセクションで作成したリソースグループを選択し、キーコンテナーに名前を付けて、リージョンを選択します。

1. HSM で保護されたキーを使用するには、価格レベルを **Standard** から **Premium** に変更します。

1. すべてのタブで、その他のオプションは既定の設定のままにします。

1. **Review + create** をクリックします。

</Procedures>

代わりに、次のシェルコマンドを実行することもできます。

```bash
# Define your variables
KV_NAME="my-zilliz-cmek-kv" # Or your preferred unique name
RESOURCE_GROUP="<your-resource-group-name>"
LOCATION="<your-region>" # e.g., eastus, chinanorth, etc.

# Create the Key Vault
az keyvault create \
  --name "$KV_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$LOCATION" \
  --sku premium \
  --enable-rbac-authorization true
```

キー作成コマンドを実行する ID には、コンテナーを自分で作成した場合でも、コンテナー内でキーを作成する権限が自動的に付与されないことがあります。次のいずれかの方法で、対象のキーコンテナーのスコープで、その ID に **Key Vault Crypto Officer** ロールを付与するよう管理者に依頼してください。

- **Azure Portal**

    対象のキーコンテナーを開き、左側のナビゲーションで **Access control (IAM)** を選択し、**+ Add** > **Add role assignment** をクリックして、キー作成コマンドを実行する ID に **Key Vault Crypto Officer** を割り当てます。

- **Azure CLI**

    管理者として次のコマンドを実行します。

    ```bash
    # Get the Object ID of the identity that will run the create-key commands:
    # - Signed-in user:    az ad signed-in-user show --query id -o tsv
    # - Service principal: az ad sp show --id "<application-client-id>" --query id -o tsv
    ASSIGNEE_OBJECT_ID="<object-id-of-the-identity-that-creates-keys>"

    # Build the scope of the target key vault from the Azure subscription and resource group:
    SUBSCRIPTION_ID=$(az account show --query id -o tsv)
    RESOURCE_GROUP="<your-resource-group-name>"
    VAULT_NAME="my-zilliz-cmek-kv"

    # Grant the role at the vault scope.
    # Set --assignee-principal-type to "ServicePrincipal" if the assignee is a service principal.
    az role assignment create \
      --assignee-object-id "$ASSIGNEE_OBJECT_ID" \
      --assignee-principal-type "User" \
      --role "Key Vault Crypto Officer" \
      --scope "/subscriptions/$SUBSCRIPTION_ID/resourceGroups/$RESOURCE_GROUP/providers/Microsoft.KeyVault/vaults/$VAULT_NAME"
    ```

</details>

このステップの終了時点で、用途に応じて次の情報が揃っている必要があります。

- Azure 側の操作に使用する場合

    Azure サブスクリプション ID、リソースグループ名、キーコンテナー名です。これらは、Azure でリソースを作成したり、権限を付与したりするために使用します。

- Zilliz Cloud コンソールで使用する場合

    コンソールのウィザードでは、対象クラスターの **Region** を選択し、Microsoft Entra の **Application (client) ID**、**Directory (tenant) ID**、およびバージョンサフィックスのない `https://<vault>.vault.azure.net/keys/<key>` 形式の **Key Identifier** を入力するよう求められます。

## Zilliz Cloud で Azure Key Vault キーを追加する\{#add-an-azure-key-vault-key-on-zilliz-cloud}

Azure Key Vault キーを追加するには、[Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインし、左側のナビゲーションペインで **Security** > **CMEK** を選択し、該当する Azure リージョンを持つプロジェクトのいずれかに移動して、**Azure KMS** タブを開き、**Create CMEK** をクリックします。次に、**Add CMEK (Azure KMS)** ダイアログボックスで手順に従ってプロセスを完了します。

開始する前に、手順で使用する Microsoft Entra アプリケーションを決定します。同じプロジェクトとリージョンにすでに登録されているアプリケーションは、**Existing Application** タブの **Select an Existing Application** ステップのドロップダウンリストに表示されます。

初回登録の場合は **New Application** タブに進みます。これは、Microsoft Entra にすでに登録されているものの、現在のプロジェクトとリージョンにはまだ登録されていないアプリケーションにも適用されます。

- 必要なアプリケーションが一覧に表示されている場合は、[既存のアプリを使用して Azure Key Vault キーを追加する](./azure-kms#add-an-azure-key-vault-key-using-an-existing-app) に進みます。

- それ以外の場合は、[新しいアプリを使用して Azure Key Vault キーを追加する](./azure-kms#add-an-azure-key-vault-key-using-a-new-app) に進みます。

### 既存のアプリを使用して Azure Key Vault キーを追加する\{#add-an-azure-key-vault-key-using-an-existing-app}

**Existing Application** タブの **Select an Existing Application** のドロップダウンリストに必要なアプリケーションが含まれている場合は、このセクションの手順に従います。それ以外の場合は、[新しいアプリを使用して Azure Key Vault キーを追加する](./azure-kms#add-an-azure-key-vault-key-using-a-new-app) を参照してください。

<Procedures>

1. **Select an Existing Application** で **Region** と **Application** を選択します。

    ![VcfbwAQCWhRCFpbt9rIcP7Jrn3g](https://zdoc-images.s3.us-west-2.amazonaws.com/VcfbwAQCWhRCFpbt9rIcP7Jrn3g.png)

    <Procedures>

    1. ドロップダウンリストから対象リージョンを選択します。

    1. ドロップダウンリストから対象の Entra アプリケーション ID を選択します。

    1. 下に表示される **Application (client) ID** と **Directory (tenant) ID** を確認し、Next をクリックします。

    </Procedures>

1. キーを作成または既存のキーを使用し、キー識別子を送信します。

    ![X7FRwIkoHh4GFbbqDmtc7G1Xn2c](https://zdoc-images.s3.us-west-2.amazonaws.com/X7FRwIkoHh4GFbbqDmtc7G1Xn2c.png)

    <Procedures>

    1. キーの名前と所属するキーコンテナーを設定して新しいキーを作成し、指定されたコマンドを Azure Cloud Shell で実行します。コマンドを実行する前に、Azure CLI を実行する ID に、対象のキーコンテナーでキーを作成する権限があることを確認してください。

    1. コマンドの出力に含まれるキー識別子を **Key Identifier** に入力します。

        キー識別子は、バージョンサフィックスのない https://&lt;vault&gt;.vault.azure.net/keys/&lt;key&gt; の形式である必要があります。コマンドの出力または Azure Portal からコピーしたアドレスの末尾にバージョンセグメントが付いている場合は、貼り付ける前にその末尾のセグメントを削除してください。バージョンサフィックス付きのキー識別子は拒否されます。
        コマンドが権限エラーで失敗する場合は、対象のキーコンテナーのスコープで、コマンドを実行する ID に **Key Vault Crypto Officer** ロールを付与するよう管理者に依頼してください。詳細については、[キーコンテナーを作成する](./azure-kms#create-a-key-vault) を参照してください。付与が有効になった後、元の ID でコマンドを再実行してください。

    1. Next をクリックします。

    </Procedures>

1. キーを検証します。

    ![KqouwgKN2hF7ihbZxQYczLTWnhh](https://zdoc-images.s3.us-west-2.amazonaws.com/KqouwgKN2hF7ihbZxQYczLTWnhh.png)

    <Procedures>

    1. Azure Portal に移動し、**Key Vaults** を開き、対象のコンテナーを開き、**Keys** をクリックして、Zilliz Cloud コンソールに表示されているキー名を開きます。

    1. 左側のナビゲーションで **Access Control (IAM)** を選択し、**+ Add** > **Add role assignment** をクリックします。

    1. **Role** タブで **Job function roles** をクリックし、**Key Vault Crypto User** を検索してロールを選択し、**Next** をクリックします。

    1. **Members** タブで **User, group, or service principal** を選択し、**+ Select members** をクリックし、検索ボックスに Entra アプリケーション名を入力し、Entra アプリケーションのサービスプリンシパルを選択して、**Select** をクリックします。

    1. **Review + assign** を 2 回クリックして、選択したキーのスコープでアプリケーションのサービスプリンシパルにロールを割り当てます。

    1. **This application has read, encrypt, and decrypt permissions on this key.** を選択します。

    1. Zilliz Cloud コンソールに戻り、**Validate Key** をクリックします。

    1. 検証に合格したら、**Add** をクリックします。

    </Procedures>

    **注記**: これにより、対象キーのスコープで、Entra アプリケーションのサービスプリンシパルに **Key Vault Crypto User** ロールが付与されます。これは、キーを作成する ID にコンテナーのスコープで付与される **Key Vault Crypto Officer** ロールとは別です。**Key Vault Crypto User** の代わりにカスタムロールを使用する場合、そのロールにはキーに対する読み取り、暗号化、および復号の権限が含まれている必要があります。

</Procedures>

代わりに、**Validate Key** と **Add** をクリックするのではなく、[Validate Customer Managed Encryption Key Configuration](/reference/restful/validate-customer-managed-encryption-key-configuration-v2) API と [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) API を実行することもできます。バージョンなしのキー識別子を `keyIdentifier` として使用し、アプリケーション ID とテナント ID を `externalCred` に指定します。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys/validate" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "az-westus3",
    "keyIdentifier": "https://my-zilliz-cmek-kv.vault.azure.net/keys/my-zilliz-cmek-key",
    "externalCred": {
        "clientId": "00001111-aaaa-2222-bbbb-3333cccc4444",
        "tenantId": "11112222-aaaa-3333-bbbb-4444dddd5555"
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

検証が成功したら、同じリクエスト本文を [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) エンドポイントに送信して、キーを追加します。

```bash
curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "az-westus3",
    "keyIdentifier": "https://my-zilliz-cmek-kv.vault.azure.net/keys/my-zilliz-cmek-key",
    "externalCred": {
        "clientId": "00001111-aaaa-2222-bbbb-3333cccc4444",
        "tenantId": "11112222-aaaa-3333-bbbb-4444dddd5555"
    }
}'

# {
#     "code": 0,
#     "data": {
#         "integrationId": "integ-xxxxxxxxxxxxxxxxxxx"
#     }
# }
```

### 新しいアプリを使用して Azure Key Vault キーを追加する\{#add-an-azure-key-vault-key-using-a-new-app}

**Existing Application** タブの **Select an Existing Application** のドロップダウンリストに必要なアプリケーションが含まれていない場合は、**New Application** タブに切り替え、このセクションの手順に従います。それ以外の場合は、[既存のアプリを使用して Azure Key Vault キーを追加する](./azure-kms#add-an-azure-key-vault-key-using-an-existing-app) を参照してください。

<Procedures>

1. **Region** を選択し、Set Up the Application and Federated Credential で **Application (client) ID** と Directory (tenant) ID を設定します。

    ![IPTPw02X0hVb8Bb2W2LcYRS3ncc](https://zdoc-images.s3.us-west-2.amazonaws.com/IPTPw02X0hVb8Bb2W2LcYRS3ncc.png)

    <Procedures>

    1. ドロップダウンリストから対象リージョンを選択します。

    1. **Application (client) ID** と Directory (tenant) ID を設定します。

    1. Azure Portal に移動して Entra アプリケーションを見つけ、アプリケーション名をクリックします。

    1. 左側のナビゲーションで **Manage** > **Certificates & secrets** を選択し、**Federated credentials** をクリックして、**+ Add credential** をクリックします。

    1. **Add a credential** ページで、**Federated credential scenario** の **Kubernetes accessing Azure resources** を選択します。

    1. **クラスター issuer URL**、**Namespace**、**Service account name** に、Zilliz Cloud コンソールに表示される値を入力し、**Subject identifier** と **Audience** を検証します。

    1. 認証情報に名前を付け、**Add** をクリックします。

    </Procedures>

1. キーを作成または既存のキーを使用し、キー識別子を送信します。

    ![M9unwFmYhhfd0Hb0E9ZcVxbnnhb](https://zdoc-images.s3.us-west-2.amazonaws.com/M9unwFmYhhfd0Hb0E9ZcVxbnnhb.png)

    <Procedures>

    1. キーの名前と所属するキーコンテナーを設定して新しいキーを作成し、指定されたコマンドを Azure Cloud Shell で実行します。コマンドを実行する前に、Azure CLI を実行する ID に、対象のキーコンテナーでキーを作成する権限があることを確認してください。

    1. コマンドの出力に含まれるキー識別子を **Key Identifier** に入力します。

        キー識別子は、バージョンサフィックスのない `https://<vault>.vault.azure.net/keys/<key>` の形式である必要があります。コマンドの出力または Azure Portal からコピーしたアドレスの末尾にバージョンセグメントが付いている場合は、貼り付ける前にその末尾のセグメントを削除してください。バージョンサフィックス付きのキー識別子は拒否されます。

        コマンドが権限エラーで失敗する場合は、対象のキーコンテナーのスコープで、コマンドを実行する ID に **Key Vault Crypto Officer** ロールを付与するよう管理者に依頼してください。詳細については、[キーコンテナーを作成する](./azure-kms#create-a-key-vault) を参照してください。付与が有効になった後、元の ID でコマンドを再実行してください。

    1. **Next** をクリックします。

    </Procedures>

1. キーを検証します。

    ![SyC7wz0QKh8XlHbMpNzcdCYEnyd](https://zdoc-images.s3.us-west-2.amazonaws.com/SyC7wz0QKh8XlHbMpNzcdCYEnyd.png)

    <Procedures>

    1. Azure Portal に移動し、**Key Vaults** を開き、対象のコンテナーを開き、**Keys** をクリックして、Zilliz Cloud コンソールに表示されているキー名を開きます。

    1. 左側のナビゲーションで **Access Control (IAM)** を選択し、**+ Add** > **Add role assignment** をクリックします。

    1. **Role** タブで **Job function roles** をクリックし、**Key Vault Crypto User** を検索してロールを選択し、**Next** をクリックします。

    1. **Members** タブで **User, group, or service principal** を選択し、**+ Select members** をクリックし、検索ボックスに Entra アプリケーション名を入力し、Entra アプリケーションのサービスプリンシパルを選択して、**Select** をクリックします。

    1. **Review + assign** を 2 回クリックして、選択したキーのスコープでアプリケーションのサービスプリンシパルにロールを割り当てます。

    1. **This application has read, encrypt, and decrypt permissions on this key.** を選択します。

    1. Zilliz Cloud コンソールに戻り、**Validate Key** をクリックします。

    1. 検証に合格したら、**Add** をクリックします。

    </Procedures>

    <Admonition type="info" title="Notes">

    これにより、対象キーのスコープで、Entra アプリケーションのサービスプリンシパルに **Key Vault Crypto User** ロールが付与されます。これは、キーを作成する ID にコンテナーのスコープで付与される **Key Vault Crypto Officer** ロールとは別です。**Key Vault Crypto User** の代わりにカスタムロールを使用する場合、そのロールにはキーに対する読み取り、暗号化、および復号の権限が含まれている必要があります。

    </Admonition>

</Procedures>

代わりに、Zilliz Cloud コンソールからコピーするのではなく、[Prepare Customer Managed Encryption Key Authorization Materials](/reference/restful/prepare-customer-managed-encryption-key-authorization-materials-v2) API を呼び出して、**クラスター issuer URL**、**Namespace**、**Service account name** の値を取得することもできます。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/customerManagedEncryptionKeys/authorizationMaterials" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxx",
    "regionId": "az-westus3"
}'

# {
#     "code": 0,
#     "data": {
#         "credential": {
#             "clusterIssuerUrl": "<cluster-issuer-url>",
#             "namespace": "<namespace>",
#             "serviceAccountName": "<service-account-name>"
#         }
#     }
# }
```

返された値を使用して Entra アプリケーションにフェデレーション資格情報を追加した後、[既存のアプリを使用して Azure Key Vault キーを追加する](./azure-kms#add-an-azure-key-vault-key-using-an-existing-app) の説明に従って、RESTful API 経由でキーを検証して追加できます。

## Azure Key Vault キーを管理する\{#manage-azure-key-vault-keys}

追加した Azure Key Vault キーは、Zilliz Cloud コンソールで表示できます。

![Q5lCwkbomhYAwbbE8wQcOnTgnkd](https://zdoc-images.s3.us-west-2.amazonaws.com/Q5lCwkbomhYAwbbE8wQcOnTgnkd.png)

<Procedures>

1. 対象のプロジェクトを見つけます。

1. 左側のナビゲーションペインで **Security** > **CMEK** をクリックします。

1. **Azure KMS** をクリックして、追加したキーを表示します。

1. （任意）**Remove** をクリックして、不要になったキーを削除します。

</Procedures>

代わりに、追加したキーをプログラムで管理することもできます。次の `GET` リクエストは、対象プロジェクトに追加されたすべての Key Vault キーを一覧表示します。特定のキーの詳細については、その `integrationId` を指定して [Describe Customer Managed Encryption Key](/reference/restful/describe-customer-managed-encryption-key-v2) を呼び出します。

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
#                 "regionId": "az-westus3",
#                 "keyIdentifier": "https://my-zilliz-cmek-kv.vault.azure.net/keys/my-zilliz-cmek-key",
#                 "externalCred": {
#                     "clientId": "00001111-aaaa-2222-bbbb-3333cccc4444",
#                     "tenantId": "11112222-aaaa-3333-bbbb-4444dddd5555"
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

キーが不要になったら、[Delete Customer Managed Encryption Key Configuration](/reference/restful/delete-customer-managed-encryption-key-configuration-v2) API を呼び出して削除することもできます。削除すると Zilliz Cloud からキーの登録が削除されるだけで、Azure のキーは削除されず、Azure のロール割り当ても取り消されません。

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

Zilliz Cloud は 10 分ごとに、一覧表示されたキーの可用性をスキャンします。一覧表示された KMS キーのステータスに関するプロジェクトアラートを作成することもできます。詳細については、[プロジェクトアラートの管理](/docs/manage-project-alerts) を参照してください。

KMS キーが不要になったら、それを使用しているクラスターがない場合に削除できます。

## Azure KMS キーを使用する\{#use-azure-kms-keys}

KMS キーを Zilliz Cloud に追加すると、そのキーを使用して暗号化されたクラスターを作成し、バックアップと復元を行うことができます。

### 暗号化されたクラスターを作成する\{#create-an-encrypted-cluster}

クラスターを作成するリージョンで KMS キーを選択します。

![RGUrbElsSoc61JxikfWcoTCrnHe](https://zdoc-images.s3.us-west-2.amazonaws.com/rgurbelssoc61jxikfwcotcrnhe.png "RGUrbElsSoc61JxikfWcoTCrnHe")

KMS キーを追加した後、次のようにして暗号化されたクラスターを作成できます。

<Procedures>

1. **Choose Deployment Option** セクションで **Dedicated** をクリックします。

1. クラスターのクラウドプロバイダーとリージョンを選択します。

1. **Encryption at Rest with CMEK** を有効にし、既存の KMS キーを選択します。選択できるのは、作成するクラスターと同じリージョンにある KMS キーのみです。

1. 概要を確認してから、**Create クラスター** をクリックします。

    ![Iy8JbR19eoBQ4YxV1PjcLfUinl7](https://zdoc-images.s3.us-west-2.amazonaws.com/iy8jbr19eobq4yxv1pjclfuinl7.png "Iy8JbR19eoBQ4YxV1PjcLfUinl7")

    暗号化されたクラスターの **Overview** ページでは、上の図に示すように、クラスター名の右側にキーアイコンが表示されます。暗号化されたクラスターで作成されるすべてのコレクションは、既定で暗号化されます。

</Procedures>

### 暗号化されたバックアップファイルから復元する\{#restore-from-an-encrypted-backup-file}

暗号化されたバックアップを新しいクラスターに復元すると、Zilliz Cloud は復元前に、バックアップファイルに関連付けられた KMS キーを使用してデータを復号します。そのため、バックアップは暗号化の有無にかかわらず新しいクラスターに復元できます。

![WaApbDlaYoywaMxxUMxcQLAOnDe](https://zdoc-images.s3.us-west-2.amazonaws.com/waapbdlayoywamxxumxcqlaonde.png "WaApbDlaYoywaMxxUMxcQLAOnDe")

暗号化されたバックアップからの復元手順は、**Encryption at Rest with CMEK** を有効にするかどうかを除き、通常の復元とほぼ同じです。

![V1QJb3SK1oGa11xLljhcxKQEnkc](https://zdoc-images.s3.us-west-2.amazonaws.com/v1qjb3sk1oga11xlljhcxkqenkc.png "V1QJb3SK1oGa11xLljhcxKQEnkc")

- このオプションを有効にすると、復元後に作成されるクラスターは、以下に指定する KMS キーを使用して暗号化されます。

- このオプションを無効にすると、復元後に作成されるクラスターは暗号化されません。

## FAQ\{#faq}

### キー作成コマンドが「Failed to resolve ...」のようなエラーで失敗する\{#the-create-key-command-fails-with-an-error-like-failed-to-resolve}

コマンド内のキーコンテナー名を解決できません。次の点を確認してください。

- Azure Portal で対象のキーコンテナーを開き、**Overview** ページで正確なコンテナー名と、それに基づく **Vault URI** を確認します。コマンドで正確な名前が使用されていることを確認してください。

- Azure CLI を実行するターミナルがパブリック DNS 名を解決できることを確認してください。

### キー作成コマンドが `ForbiddenByRbac` で失敗する\{#the-create-key-command-fails-with-forbiddenbyrbac}

コマンドを実行する ID に、コンテナーでキーを作成するためのデータプレーン権限がありません。エラーメッセージに `Microsoft.KeyVault/vaults/keys/create/action` 操作が含まれている場合は、次の点を確認してください。

- 対象のキーコンテナーのスコープで、コマンドを実行する ID に **Key Vault Crypto Officer** ロールが付与されている必要があります。詳細については、[キーコンテナーを作成する](./azure-kms#create-a-key-vault) を参照してください。

- Azure のロール割り当てが反映されるまでに数分かかる場合があります。付与が有効になるのを待ってから、元の ID でコマンドを再実行してください。
