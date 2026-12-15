---
title: "Create Backup | BYOC"
slug: /create-backup
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "In Zilliz Cloud, a backup is a copy of the data that allows you to restore the entire cluster or specific collections in the event of data loss or system failure. | BYOC"
type: origin
displayed_sidebar: default
token: cloud-create-backup
sidebar_label: "Create Backup"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-backup/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Create Backup

In Zilliz Cloud, a backup is a copy of the data that allows you to restore the entire cluster or specific collections in the event of data loss or system failure.


This guide explains how to **manually create backups**. To automate backup creation, see [Schedule Automatic Backups](./schedule-automatic-backups).


## Limits\{#limits}

- **Access control**: You must be a **project admin**, **organization owner**, or have a **custom role** with backup privileges.

- **Excluded from backup**:

    - Collection TTL settings

    - Password for the default user `db_admin` (a new password is generated during [restore](./restore-from-backup-files))

    - Cluster dynamic and scheduled scaling settings

- **Cluster shard settings**: Backed up but may be adjusted during restore if the cluster CU size is reduced, due to shard-per-CU limits. See [Zilliz Cloud Limits](./limits#shards) for details.

- **Backup job restrictions**:

    - Only **one manual backup** can be active or pending at a time.

    - If **automatic backups** are enabled:

        - Manual backups cannot start while an automatic backup is in progress.

        - Automatic backups will still run if a manual backup is already in progress.

- Backups are automatically deleted 60 days after the organization is frozen due to overdue invoices.

## Create cluster backup\{#create-cluster-backup}



You can create a backup of an entire cluster and later restore either the whole cluster or selected collections.


### Via web console\{#via-web-console}

The following demo shows how to create a cluster backup on the Zilliz Cloud web console.

<Supademo id="cmcske0x90dpa9st802gnvbz9" title=""  />

<Procedures>

1. Navigate to your target project.

1. Click on **Backups** in the left navigation.

1. Click on **+ Manual Backup**.

1. Select **Cluster** as the **Backup Scope**.

1. Select the target cluster you want to back up.

1. Click on **Create**.

</Procedures>

### Via RESTful API\{#via-restful-api}

The following example creates a backup for the cluster `in01-xxxxxxxxxxxxxx`. For details about the RESTful API, see [Create Backup](/reference/restful/create-backup-v2).

```bash
export API_KEY="YOUR_API_KEY"
export BASE_URL="https://api.cloud.zilliz.com"
export CLUSTER_ID="your-cluster-id"

curl --request POST \
     --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Content-Type: application/json" \
     --data-raw '{
            "backupType": "CLUSTER"
      }'
```



The following is an example output. A backup job is generated and you can check the progress in the [project job center](/docs/byoc/job-center).


```bash
{
  "code": 0,
  "data": {
    "backupId": "backup0_c7b18539b97xxxx",
    "backupName": "Dedicated-01_backup2",
    "jobId": "job-031a8e3587ba7zqkadxxxx"
  }
}
```

## Create collection backup\{#create-collection-backup}



To back up a specific collection or a subset of collections in a cluster, create a collection-level backup.


### Via web console\{#via-web-console-1}

The following demo shows how to create a collection backup on the web console.

<Supademo id="cmcskksub0dra9st8cy34b2vi" title=""  />

<Procedures>

1. Navigate to your target project.

1. Click on **Backups** in the left navigation.

1. Click on **+ Manual Backup**.

1. Select **Collection** as the **Backup Scope**.

1. Select the target collection you want to back up.

1. Click on **Create**.

</Procedures>

### Via RESTful API\{#via-restful-api-1}

The following example creates a backup for the collection `medium_articles` in the cluster `in01-xxxxxxxxxxxxxx`. For details about the RESTful API, see [Create Backup](/reference/restful/create-backup-v2).

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/create" \
--header "Authorization: Bearer ${API_KEY}" \
--header "Content-Type: application/json" \
-d '{
    "backupType": "COLLECTION",
    "dbCollections": [
        {
            "collectionNames": [
                "medium_articles"
            ]
        }
    ]
}'
```



The following is an example output. A backup job is generated and you can check the progress in the [project job center](/docs/byoc/job-center).


```bash
{
  "code": 0,
  "data": {
    "backupId": "backup0_c7b18539b97xxxx",
    "backupName": "Dedicated-01_backup2",
    "jobId": "job-031a8e3587ba7zqkadxxxx"
  }
}
```

## FAQs\{#faqs}

### How long does a backup job take?\{#how-long-does-a-backup-job-take}

Backup duration depends on the size of your data. As a reference, backing up 700 MB typically takes about 1 second. If your cluster contains more than 1,000 collections, the process may take slightly longer.

### Can I perform DDL (Data Definition Language) operations during a backup?\{#can-i-perform-ddl-data-definition-language-operations-during-a-backup}

It is recommended to avoid major DDL (Data Definition Language) operations—such as creating or dropping collections—while a backup is in progress, as they may interfere with the process or lead to inconsistent results.

### Will backup files be deleted if the original cluster is dropped?\{#will-backup-files-be-deleted-if-the-original-cluster-is-dropped}

This depends on the creation method of the backup file. All [automatic backups](./schedule-automatic-backups) are deleted along with the original cluster. But manual cluster backups are retained permanently and will not be deleted when the cluster is deleted. You must delete them manually if no longer needed.

