---
title: "AWS KMS"
description: "AWS Key Management Service (KMS) is an AWS-managed service that makes it easy for you to create and control the keys used to encrypt and sign your data."
---

# AWS KMS

AWS Key Management Service (KMS) is an AWS-managed service that makes it easy for you to create and control the keys used to encrypt and sign your data.

## Overview

In typical cases, you do not use your KMS key to encrypt your data in a Zilliz Cloud cluster. Instead, you use the KMS key to encrypt an encryption zone key (EZK), use the EZK to encrypt a data encryption key (DEK), and use the DEK to encrypt your data.

![YJRcwu5BLhm8Hub1eiZcDiIdnDh](https://zdoc-images.s3.us-west-2.amazonaws.com/YJRcwu5BLhm8Hub1eiZcDiIdnDh.png)

For details on how encryption works and its scope, refer to [this section](./cmek#how-encryption-works). For more information on the CMEK feature's limitations, refer to [this section](./cmek#limitations). To use the CMEK feature, follow the procedure on this page.

## Before you start

- You have installed AWS CLI or have access to AWS CloudShell.

    For details, refer to [this page](https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-getting-started.html).

- You have sufficient permissions to run key management commands.

## Add a KMS key

Each project allows up to **20** keys, regardless of the KMS providers. You can either add an existing KMS key or follow the instructions in the Zilliz Cloud console to create a KMS key and add it to Zilliz Cloud.

<include target="saas">

## Procedures

To add an AWS KMS key, log in to the [Zilliz Cloud console](https://cloud.zilliz.com/login), choose **Security** > **CMEK** from the left navigation pane, go into one of your projects with an applicable AWS region, click **+ CMEK**, and follow the steps in the **Add CMEK (AWS KMS)** dialog box to complete the process.

Before you start, you need to determine the IAM role to use during the procedure. Available IAM roles will be listed in Zilliz Cloud once you use it to add KMS keys. Check the drop-down list in the **Select AWS IAM Role** step in the **Existing IAM Role** tab and determine whether the IAM role you need is listed.

- If yes, go to [Add a KMS key using an existing role](./aws-kms#add-a-kms-key-using-an-existing-role).

- Otherwise, go to [Add a KMS key using a new role](./aws-kms#add-a-kms-key-using-a-new-role).

### Add a KMS key using an existing role

If the drop-down list in **Select AWS IAM Role** on the **Existing IAM Role** tab contains the IAM role you need, follow the steps in this section.

<Procedures>

1. Click the drop-down in the **Select AWS IAM Role** step, select an IAM role, and click **Next**.

    ![O6IxwU89jhUTHDbShkfcHzZFn00](https://zdoc-images.s3.us-west-2.amazonaws.com/O6IxwU89jhUTHDbShkfcHzZFn00.png)

1. Add the KMS key.

    ![ENW6wuQVlhaRntbKYDDcrdegnNL](https://zdoc-images.s3.us-west-2.amazonaws.com/ENW6wuQVlhaRntbKYDDcrdegnNL.png)

    1. Select the target region in step 1.

    1. **(Optional)** Copy the command in step 2 and execute it in your AWS CloudShell.

        This step is optional. If you already have a KMS key created with the specified IAM role, you can skip this step and proceed to the next. This is useful for adding multi-region replica keys.

        <Admonition type="info" title="Notes">

        After you back up an encrypted Zilliz Cloud cluster from one cloud region to another, you must use the same key that encrypted the original cluster to decrypt the backup in the target region.

        In this case, you can replicate the key to the region hosting the backup and submit it to Zilliz Cloud using an existing IAM role.

        For details on creating multi-region replica keys, read [this page](https://docs.aws.amazon.com/kms/latest/developerguide/multi-region-keys-replicate.html) in the AWS documentation.

        </Admonition>

    1. Copy and paste the KMS key ARN in the following locations:

        - Your IAM role's policy [on the AWS console](https://console.aws.amazon.com/iam/home#/roles).

            Click the name of the role in the role list, find the role policy in the **Permissions** tab, and append the copied KMS key to the `Resource` node.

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

        - Step 3 in the above dialog box on Zilliz Cloud.

    1. Click **Validate KMS Key** at the bottom of the dialog box.

    1. Once the validation succeeds, click **Add**.

</Procedures>

<NextChannel action="include">

Alternatively, you can run the [Validate Customer Managed Encryption Key Configuration](/reference/restful/validate-customer-managed-encryption-key-configuration-v2) and [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) APIs instead of clicking **Validate KMS Key** and **Add** in the dialog box. The following `POST` request verifies the IAM role, the key metadata, and the enabled state of the key without registering it.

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

Once the validation succeeds, send the same request body to the [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) endpoint to add the key:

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

</NextChannel>

### Add a KMS key using a new role

If the drop-down list in **Select AWS IAM Role** on the **Existing IAM Role** tab does not contain the IAM role you need, follow the steps in this section.

<Procedures>

1. Click **New IAM Role**.

1. Create an IAM role and add Zilliz Cloud to its trust policy.

    Create an IAM role if you do not already have one listed on Zilliz Cloud. This requires executing commands in your AWS CloudShell.

    <Supademo id="cmkxdx3yy00txru0hopj1eiwg" title=""  />

    1. Copy the file name of the trust policy from the Zilliz Cloud console, and run the `vi` command in your AWS CloudShell to create the trust policy file.

        ```bash
        vi role-trust-policy.json
        ```

    1. Press **I** to enter insert mode.

    1. Copy the trust policy JSON in **Step 1**, and paste it into the terminal.

    1. Press **ESC** and enter `:wq` to save the JSON file.

    1. Enter the name of the role to create in **Step 2**.

    1. Copy the command in **Step 3**, and paste it into the terminal.

    1. Press **Enter** to run the command.

    1. In the command output, copy the role's ARN and paste it into the text box in **Step 4**.

    1. Click **Next**.

1. Create a KMS key

    <Supademo id="cmkxdwufl000isl0i5nfkxzvy" title=""  />

    1. Select a cloud region in **Step 1**.

    1. Copy the command in **Step 2**, and paste it into the terminal.

    1. Press **Enter** to run the command.

    1. In the command output, copy the key's ARN and paste it into the text box in **Step 3**.

    1. Click **Next**.

1. Associate the KMS key with the IAM role.

    <Supademo id="cmkxdx8eu00szs50igvo0f2ti" title=""  />

    1. Run the `vi` command to create the required role policy JSON file in **Step 1**.

    1. Copy the command in Step 2, and paste it into the terminal.

    1. Press **Enter** to run the command.

    1. Once the command is executed, click **Validate KMS Key** at the bottom of the dialog box.

    1. Once the validation succeeds, click **Add**.

</Procedures>

<NextChannel action="include">

Alternatively, you can call the [Prepare Customer Managed Encryption Key Authorization Materials](/reference/restful/prepare-customer-managed-encryption-key-authorization-materials-v2) API to obtain the trust policy, the IAM permissions policy, and the External ID of your project, instead of copying them from the dialog box.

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

This API only returns the authorization materials: it does not create the IAM role or the KMS key. After creating the IAM role with the returned trust policy, attaching the returned IAM policy to the role, and creating or reusing a KMS key covered by that policy, you can validate and add the key via the RESTful API as described in [Add a KMS key using an existing role](./aws-kms#add-a-kms-key-using-an-existing-role).

</NextChannel>

</include>

<include target="paas">

If the drop-down list in the **Select AWS IAM Role** step is empty, you need to add a CMEK role using [Zilliz Cloud Terraform provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs) in advance.

<Procedures>

1. Click the drop-down in the **Select AWS IAM Role** step, select an IAM role, and click **Next**.

    ![FbqvwpUuahSvMyb02IUcT1iNn6f](https://zdoc-images.s3.us-west-2.amazonaws.com/FbqvwpUuahSvMyb02IUcT1iNn6f.png)

1. Add the KMS key.

    ![OVdjw9ZFghQKnsbaX67cAPkWn2b](https://zdoc-images.s3.us-west-2.amazonaws.com/OVdjw9ZFghQKnsbaX67cAPkWn2b.png)

    1. Select the target region in step 1.

    1. **(Optional)** Copy the command in step 2 and execute it in your AWS CloudShell.

        This step is optional. If you already have a KMS key created with the specified IAM role, you can skip this step and proceed to the next. This is useful for adding multi-region replica keys.

        <Admonition type="info" title="Notes">

        After you back up an encrypted Zilliz Cloud cluster from one cloud region to another, you must use the same key that encrypted the original cluster to decrypt the backup in the target region.

        In this case, you can replicate the key to the region hosting the backup and submit it to Zilliz Cloud using an existing IAM role.

        For details on creating multi-region replica keys, read [this page](https://docs.aws.amazon.com/kms/latest/developerguide/multi-region-keys-replicate.html) in the AWS documentation.

        </Admonition>

    1. Copy and paste the KMS key ARN in the following locations:

        - Your IAM role's policy [on the AWS console](https://console.aws.amazon.com/iam/home#/roles).

            Click the name of the role in the role list, find the role policy in the **Permissions** tab, and append the copied KMS key to the `Resource` node.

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

        - Step 3 in the above dialog box on Zilliz Cloud.

    1. Click **Validate KMS Key** at the bottom of the dialog box.

    1. Once the validation succeeds, click **Add**.

</Procedures>

<NextChannel action="include">

Alternatively, you can run the [Validate Customer Managed Encryption Key Configuration](/reference/restful/validate-customer-managed-encryption-key-configuration-v2) and [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) APIs instead of clicking **Validate KMS Key** and **Add** in the dialog box. The following `POST` request verifies the IAM role, the key metadata, and the enabled state of the key without registering it.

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

Once the validation succeeds, send the same request body to the [Create Customer Managed Encryption Key Configuration](/reference/restful/create-customer-managed-encryption-key-configuration-v2) endpoint to add the key:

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

</NextChannel>

</include>

<Admonition type="info" title="Notes">

When you use a KMS key to encrypt a Zilliz Cloud cluster, the cluster checks the key's availability every 10 minutes. It becomes available only after it detects that the key is available.

</Admonition>

## Manage AWS KMS keys

You can view the added AWS KMS keys on the Zilliz Cloud console.

![S3NKwZYR7hj6ocbkpIQcB66Unyg](https://zdoc-images.s3.us-west-2.amazonaws.com/S3NKwZYR7hj6ocbkpIQcB66Unyg.png)

<Procedures>

1. Find your target project.

1. In the left navigation pane, click on **Security** > **CMEK**.

1. Click **Amazon KMS** to view added keys.

1. (Optional) Click **Remove** to remove obsolete ones.

</Procedures>

<NextChannel action="include">

Alternatively, you can manage the added keys programmatically. The following `GET` request lists all KMS keys added to the target project. For details of a specific key, call [Describe Customer Managed Encryption Key](/reference/restful/describe-customer-managed-encryption-key-v2) with its `integrationId`.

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

When a KMS key is no longer needed, you can also remove it by calling the [Delete Customer Managed Encryption Key Configuration](/reference/restful/delete-customer-managed-encryption-key-configuration-v2) API. Deleting only removes the key registration from Zilliz Cloud and does not delete the key or revoke any IAM permissions in AWS KMS.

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

<include target="saas">

Zilliz Cloud will scan the availability of the listed keys every 10 minutes. You can also create project alerts regarding the status of the listed KMS keys. For details, refer to [Manage Project Alerts](./manage-project-alerts#create-a-project-alert).

</include>

When a KMS key is no longer needed, you can delete it if any clusters do not use it.

## Use AWS KMS keys

Once you have added a KMS key to Zilliz Cloud, you can use it to create encrypted clusters and to back up and restore them.

### Create an encrypted cluster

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

### Restore from an encrypted backup file

When you restore an encrypted backup to a new cluster, Zilliz Cloud will use the KMS key associated with the backup file to decrypt the data before restoration. Therefore, you can restore the backup to a new cluster with or without encryption.

![WaApbDlaYoywaMxxUMxcQLAOnDe](https://zdoc-images.s3.us-west-2.amazonaws.com/waapbdlayoywamxxumxcqlaonde.png "WaApbDlaYoywaMxxUMxcQLAOnDe")

The restoration procedure from an encrypted backup is almost the same as a normal restoration, except for whether to enable **Encryption at Rest with CMEK**.

![V1QJb3SK1oGa11xLljhcxKQEnkc](https://zdoc-images.s3.us-west-2.amazonaws.com/v1qjb3sk1oga11xlljhcxkqenkc.png "V1QJb3SK1oGa11xLljhcxKQEnkc")

- When this option is enabled, the cluster created after the restoration is encrypted using the KMS key specified below.

- When this option is disabled, the cluster created after the restoration is unencrypted.
