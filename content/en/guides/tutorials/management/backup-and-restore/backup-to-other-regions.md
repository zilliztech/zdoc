---
title: "Cross-Region Backup | Cloud"
slug: /backup-to-other-regions
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Cross-region backup in Zilliz Cloud enhances data protection by copying backups to multiple cloud regions. It safeguards against regional outages and supports disaster recovery, business continuity, and high availability by minimizing risks from localized failures. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-backup-to-other-regions
sidebar_label: "Cross-Region Backup"
sidebar_position: 83
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/backup-to-other-regions/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Cross-Region Backup

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

This feature is available only on Business Critical (SaaS).

</FeatureNote>

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

This feature is available in all AWS regions and in all Google Cloud regions. It is not available on Microsoft Azure.

</FeatureNote>

Cross-region backup in Zilliz Cloud enhances data protection by copying backups to multiple cloud regions. It safeguards against regional outages and supports disaster recovery, business continuity, and high availability by minimizing risks from localized failures.

This guide walks you through how to use cross-region backup on Zilliz Cloud.

## Limits\{#limits}

- **Access control**: You must be a **project admin**, **organization owner**, or have a **custom role** with backup privileges.

- **Excluded from backup**:

    - Collection TTL settings

    - Password for the default user `db_admin` (a new password is generated during [restore](./restore-from-backup-files))

    - Cluster dynamic and scheduled scaling settings

- **Cluster shard settings**: Backed up but may be adjusted during restore if the cluster CU size is reduced, due to shard-per-CU limits. See [Zilliz Cloud Limits](./limits#shards) for details.

- **Backup job restrictions**: Cross-region backup copy job will start after original backup job is completed.

## Procedures\{#procedures}

You can enable cross-region backup either when [creating a backup manually](./create-backup) or when [scheduling automatic backups](./schedule-automatic-backups).

- **Manual backup:** If you choose cross-region backup during manual creation, all copied backups are permanently retained.

- **Scheduled backup:** If you choose cross-region backup during scheduled backups, you must configure a retention period for the copied backup file in each region.

<Admonition type="info" title="Notes">

- You can select regions only for the same cloud provider as the original region.

</Admonition>

The following demo shows how to use cross-region backup when manually creating a backup. For details about how to use cross-region backup while scheduling automatic backups, refer to [Schedule Automatic Backups](./schedule-automatic-backups).

<Supademo id="cmgkg6um62deokrn973s89qfx" title=""  />

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Backups** tab.

1. Click on **+ Manual Backup**.

1. Click on **+ Region**.

1. Select the preferred regions and set the backup retention.

1. Click on **Create**.

</Procedures>

You can also use the Zilliz Cloud RESTful API to create cross-region copies of the backup created in the same region as the target cluster manually as follows:

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"
export CLUSTER_ID="inxx-xxxxxxxxxxxxxxx"

curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "backupType": "COLLECTION",
    "dbCollections": [
        {
            "dbName": "my_database",
            "collectionNames": [
                "collection_1",
                "collection_2"
            ]
        }
    ],
    "crossRegionCopies": [
        {
            "regionId": "aws-us-west-2"
        },
        {
            "regionId": "aws-us-east-1"
        }
    ]
}'
```

The output will be similar to the following:

```json
{
    "code": 0,
    "data": {
        "backupId": "backupx_xxxxxxxxxxxxxxx",
        "backupName": "Dedicated_01",
        "jobId": "job-xxxxxxxxxxxxxxxxxxxxxx"
    }
}
```

In the [Jobs](/docs/job-center) list, you will first see the original backup job. Once it completes, additional jobs appear for copying the backup file to each selected region, with one record per region.

## Billing implications\{#billing-implications}

When you choose cross-region backup, two types of charges may apply:

- **Storage cost:** Based on the region where the copied backup file is stored. To understand how storage cost is calculated, see [Storage Cost](/docs/storage-cost).

- **Data transfer cost:** Based on the traffic between the source region and the target regions. To understand how storage cost is calculated, see [Data Transfer Cost](/docs/data-transfer-cost).

For detailed rates, see [Pricing Guide](https://zilliz.com/pricing/pricing-guide).

### Example\{#example}

Suppose your cluster is deployed in **GCP us-west1 (Oregon)** and you need to copy the backup file of this cluster to two different regions, **GCP us-east4 (Virginia, USA)** and **GCP europe-west3 (Frankfurt)**:

- **Original Backup File Size**: 20 GB

- **Retention Period of Copied Backups**: 1 Month

- **Unit Price**:

    - The unit price of backup storage on GCP is **&#36;0.02/GB per month**.

    - Data transfer from GCP us-west1 (Oregon) to GCP us-central1 (Iowa) is billed at the same-continent cross-region rate of **&#36;0.02/GB**.

    - Data transfer from GCP us-west1 (Oregon) to GCP europe-west3 (Frankfurt) is billed at the different-continent cross-region rate of **&#36;0.08/GB**.

The following is the cost calculation:

- <strong>Storage cost:</strong> `20 GB × $0.02/GB per month × 1 month × 2 copies = $0.80`

- **Data transfer cost:** `(20 GB × $0.02/GB) + (20 GB × $0.08/GB) = $2.00`

- **Total cost:** `$0.80 (storage) + $2.00 (data transfer) = $2.80`

## FAQ\{#faq}

**Why can’t I use cross-region backup?**

To use cross-region backup, ensure that:

- **Your project is on the Business Critical plan.**

- **Your project is configured as a multi-region project.** Add all regions you want to use as backup destinations to the project.

For instructions on upgrading your project plan and adding regions, see [Manage Projects](/docs/manage-projects).
