---
title: "Google Cloud KMS | Cloud"
slug: /gcp-kms
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Google Cloud Key Management Service (KMS) is a Google Cloud-managed service that makes it easy for you to create and control the keys used to encrypt and sign your data. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-gcp-kms
sidebar_label: "Google Cloud KMS"
sidebar_position: 61
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/gcp-kms/source.md"

---

import Procedures from '@site/src/components/Procedures';

# Google Cloud KMS

Google Cloud Key Management Service (KMS) is a Google Cloud-managed service that makes it easy for you to create and control the keys used to encrypt and sign your data.

## Overview\{#overview}

In Google Cloud KMS, an encryption key is represented as a **CryptoKey**, that belongs to a **key ring** in a specific Google Cloud location. When you configure CMEK for Zilliz Cloud, you provide the CryptoKey that Zilliz Cloud uses to encrypt data. The key ring organizes the key but is not itself an encryption key.

In typical cases, you do not use a CryptoKey to encrypt your data in a Zilliz Cloud cluster. Instead, you use the CryptoKey to encrypt an encryption zone key (EZK), use the EZK to encrypt a data encryption key (DEK), and use the DEK to encrypt your data.

![Cqi8wMUzHhKJD0bEzR2csNWAnNe](https://zdoc-images.s3.us-west-2.amazonaws.com/Cqi8wMUzHhKJD0bEzR2csNWAnNe.png)

For details on how encryption works and its scope, refer to [this section](./cmek#how-encryption-works). For more information on the CMEK feature's limitations, refer to [this section](./cmek#limitations). To use the CMEK feature, follow the procedure on this page.

## Before you start\{#before-you-start}

- All Bash commands in this guide run in [Google Cloud Shell](https://shell.cloud.google.com/).

- You have sufficient permissions to run key management commands.

## Add Google Cloud CryptoKey\{#add-google-cloud-cryptokey}

Each project allows up to **20** keys, regardless of the KMS providers. To add a Google Cloud CryptoKey to Zilliz Cloud, you can either use an existing key ring or create a new one and create the CryptoKey in it.

To add a Google Cloud CryptoKey, log in to the [Zilliz Cloud console](https://cloud.zilliz.com/login), choose **Network** > **CMEK** from the left navigation pane, go into one of your projects with an applicable Google Cloud region, click **+ CMEK**, and follow the steps in the **Add CMEK (Google Cloud KMS)** dialog box to complete the process.

<NextChannel action="include">

Alternatively, you can call the [Prepare Customer Managed Encryption Key Authorization Materials](/reference/restful/prepare-customer-managed-encryption-key-authorization-materials-v2) API to obtain the dedicated service account and the permissions to grant on the key, instead of clicking **Prepare Service Account** in the dialog box.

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

This API only prepares the authorization materials: creating the key ring and the CryptoKey is not covered, so create them with `gcloud`, or with the commands prepared by the console dialog, before validating and registering the key.

</NextChannel>

<Procedures>

1. Select region and prepare service account.

    ![F1IIwn3g9hxwxBb9DHlcmJKunig](https://zdoc-images.s3.us-west-2.amazonaws.com/F1IIwn3g9hxwxBb9DHlcmJKunig.png)

    1. Click the drop-down in the **Select the region** step.

    1. Click **Prepare Service Account** in the **Prepare a dedicated Google service account** step.

        Zilliz Cloud will generate a service account with short-lived credentials in the specified region. When you see **Ready** below the generated **Service Account Email**, click **Next**.

1. Create Google Cloud KMS key.

    ![HR1QwmmaCh3p6kbkS7IcvbDfnof](https://zdoc-images.s3.us-west-2.amazonaws.com/HR1QwmmaCh3p6kbkS7IcvbDfnof.png)

    1. Verify the displayed region and fill in your **GCP Project ID**, **Protection level**, **Key ring name**, and **Key name**. The values specified in these slots modify the commands listed in the template below.

        If you do not already have an existing key ring, the name specified in **Key ring name** will be used to create one. Otherwise, select **Use an existing key ring**. If you do, ensure that the specified key ring actually exists.

    1. Copy the prepared commands and run them in [Google Cloud Shell](https://shell.cloud.google.com/).

    1. Copy the key resource name returned by the commands, and paste it in **Key resource name**.

1. Configure key permissions.

    ![SVbaw9LdQhOFJNbOhfHcQ6jHnPf](https://zdoc-images.s3.us-west-2.amazonaws.com/SVbaw9LdQhOFJNbOhfHcQ6jHnPf.png)

    1. Copy the commands displayed in the dialog box and run them in [Google Cloud Shell](https://shell.cloud.google.com/).

        Running these commands will associate the necessary key permissions to the Google Cloud service account prepared in step 1.

    1. Click **Validate KMS Key**.

    1. Once the key is validated, click **Add** to add the key.

</Procedures>

<NextChannel action="include">

Alternatively, you can run the [Validate Customer Managed Encryption Key Configuration](/reference/restful/validate-customer-managed-encryption-key-configuration-v2) and [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) APIs instead of clicking **Validate KMS Key** and **Add**. Use the key resource name returned by the gcloud commands as the `keyIdentifier`, and supply the service account prepared above in `externalCred`.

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

Once the validation succeeds, send the same request body to the [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) endpoint to add the key:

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

## Manage Google Cloud KMS Keys\{#manage-google-cloud-kms-keys}

You can view the added Google Cloud KMS keys on the Zilliz Cloud console.

![JIOvwK1qghkys1b4drXcZUyFnCb](https://zdoc-images.s3.us-west-2.amazonaws.com/JIOvwK1qghkys1b4drXcZUyFnCb.png)

<Procedures>

1. Find your target project.

1. In the left navigation pane, click on **Security** > **CMEK**.

1. Click Google Cloud **KMS** to view added keys.

1. (Optional) Click **Remove** to remove obsolete ones.

</Procedures>

<NextChannel action="include">

Alternatively, you can manage the added keys programmatically. The following `GET` request lists all CryptoKeys added to the target project. For details of a specific key, call [Describe Customer Managed Encryption Key](/reference/restful/describe-customer-managed-encryption-key-v2) with its `integrationId`.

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

When a key is no longer needed, you can also remove it by calling the [Delete Customer Managed Encryption Key Configuration](/reference/restful/delete-customer-managed-encryption-key-configuration-v2) API. Deleting only removes the key registration from Zilliz Cloud and does not delete the key or revoke any granted permissions in Google Cloud KMS.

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

Zilliz Cloud will scan the availability of the listed keys every 10 minutes. You can also create project alerts regarding the status of the listed KMS keys. For details, refer to [Manage Project Alerts](/docs/manage-project-alerts).

When a KMS key is no longer needed, you can delete it if any clusters do not use it.

## Use Google Cloud KMS keys\{#use-google-cloud-kms-keys}

Once you have added a KMS key to Zilliz Cloud, you can use it to create encrypted clusters and to back up and restore them.

### Create an encrypted cluster\{#create-an-encrypted-cluster}

You can select a KMS key available in the region where you want to create the cluster to encrypt it.

![RGUrbElsSoc61JxikfWcoTCrnHe](https://zdoc-images.s3.us-west-2.amazonaws.com/rgurbelssoc61jxikfwcotcrnhe.png "RGUrbElsSoc61JxikfWcoTCrnHe")

Once you have added a KMS key, you can create an encrypted cluster as follows:

<Procedures>

1. Click **Dedicated** in the **Choose Deployment Option** section.

1. Choose the cloud provider and region for the cluster.

1. Enable **Encryption at Rest with CMEK** and select an existing KMS key. Only a KMS key in the same region as the cluster to create can be selected.

1. Review the summary, then click **Create Cluster**.

    ![Iy8JbR19eoBQ4YxV1PjcLfUinl7](https://zdoc-images.s3.us-west-2.amazonaws.com/iy8jbr19eobq4yxv1pjclfuinl7.png "Iy8JbR19eoBQ4YxV1PjcLfUinl7")

    On the **Overview** page of an encrypted cluster, there is a key icon to the right of the cluster name, as shown in the above figure. All collections created in an encrypted cluster are encrypted by default.

</Procedures>

### Restore from an encrypted backup file\{#restore-from-an-encrypted-backup-file}

When you restore an encrypted backup to a new cluster, Zilliz Cloud will use the KMS key associated with the backup file to decrypt the data before restoration. Therefore, you can restore the backup to a new cluster with or without encryption.

![WaApbDlaYoywaMxxUMxcQLAOnDe](https://zdoc-images.s3.us-west-2.amazonaws.com/waapbdlayoywamxxumxcqlaonde.png "WaApbDlaYoywaMxxUMxcQLAOnDe")

The restoration procedure from an encrypted backup is almost the same as a normal restoration, except for whether to enable **Encryption at Rest with CMEK**.

![V1QJb3SK1oGa11xLljhcxKQEnkc](https://zdoc-images.s3.us-west-2.amazonaws.com/v1qjb3sk1oga11xlljhcxkqenkc.png "V1QJb3SK1oGa11xLljhcxKQEnkc")

- When this option is enabled, the cluster created after the restoration is encrypted using the KMS key specified below.

- When this option is disabled, the cluster created after the restoration is unencrypted.
