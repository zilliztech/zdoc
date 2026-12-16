---
title: "Manage Backup Files | Cloud"
slug: /manage-backup-files
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "This guide walks you through how to view, rename, and delete existing backup files. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-backup-files
sidebar_label: "Manage Backup Files"
sidebar_position: 117
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-backup-files/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Manage Backup Files

This guide walks you through how to view, rename, and delete existing backup files.


<Admonition type="info" title="Notes">

This feature is available only to **Dedicated** clusters.

</Admonition>


## Limits\{#limits}

- **Access Control**: You must be a project admin, organization owner, or have a custom role with backup privileges.

## View backup files\{#view-backup-files}

You can view a list of all backup files—either completed or in progress—and inspect their details.

### Via web console\{#via-web-console}

To view all backups files and their details on the Zilliz Cloud web console, click on "Backups" in the left navigation.

![Cdf2b3by2o6SlOxUhKXcbMrMnth](https://zdoc-images.s3.us-west-2.amazonaws.com/cdf2b3by2o6sloxuhkxcbmrmnth.png "Cdf2b3by2o6SlOxUhKXcbMrMnth")

### Via RESTful API\{#via-restful-api}

- View all backup files

    The following example lists all backup files in the current organization, as neither project ID nor cluster ID is specified. To view backups for a specific project or cluster, include the corresponding project ID or cluster ID in your request. For details about the RESTful API, see [List Backups](/reference/restful/list-backups-v2).

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"

    curl --request GET \
         --url "${BASE_URL}/v2/backups" \
         --header "Authorization: Bearer ${TOKEN}" \
         --header "Accept: application/json"
    ```

The following is an example output.

- View details of a backup file

    The following example checks the details of a backup files. For details about the RESTful API, see [Describe Backup](/reference/restful/describe-backup-v2).

    ```bash
    export BASE_URL="https://api.cloud.zilliz.com"
    export TOKEN="YOUR_API_KEY"
    export CLUSTER_ID="your-cluster-id"
    export BACKUP_ID="your-backup-id"

    curl --request GET \
         --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/${BACKUP_ID}" \
         --header "Authorization: Bearer ${TOKEN}" \
         --header "Accept: application/json"
    ```

    The following is an example output.

    ```bash
    {
      "code": 0,
      "data": {
        "clusterId": "in01-31a6b840e50b72d",
        "clusterName": "Dediacted-01",
        "projectId": "proj-b44a39b0c51cf21791a841",
        "backupId": "backup0_1e3c0988ecb7f0d",
        "backupName": "Dedicated-01_backup1",
        "backupType": "CLUSTER", // cluster/collection
        "creationMethod": "MANUAL", // auto/manual
        "status": "AVAILABLE",
        "size": 112, // unit: B
        "regionId": "aws-us-west-2",
        "expireTime": "2024-08-30T16:49:50Z",
        "collections": [
           {
               "collectionName": "medium_articles",
               "description": "Sample collection",
               "status": "LOADED" // LOADED/UNLOADED
           }
         ],
         "dbCollections": [
            {
              "dbName": "",
              "collections": [
               {
                   "collectionName": "medium_articles",
                   "description": "Sample collection",
                   "status": "LOADED" // LOADED/UNLOADED
               }
               ]
            }
         ],
        "createTime": "2024-07-30T16:49:50Z",
        "restoreNewInstancePolicies": [
                "LATEST",
                "ORIGINAL"
             ]
      }
    }
    ```

## Rename backup files\{#rename-backup-files}

Currently, renaming backup files is supported only via the web console.

The following demo shows how to rename a backup file on the Zilliz Cloud web console.

<Supademo id="cmcsspyv70hpq9st8rz5ro3qa" title=""  />

<Procedures>

1. In the left navigation, click on **Backups**.

1. Find the target backup file and click on **...** under **Actions**. Select **Rename**.

1. Enter a new name for the backup file.

1. Click on **Save**.

</Procedures>

## Delete backup files\{#delete-backup-files}

Zilliz Cloud handles deletion differently based on how the backup was created:

- **Manual backups** are retained permanently, even if the cluster is deleted. To reduce costs, it is recommended to manually delete backups when they are no longer needed.

- **Automatic backups** are deleted automatically after their retention period ends or when the associated cluster is deleted. You can also delete them manually at any time.

### Via web console\{#via-web-console-1}

The following demo shows how to delete a back file on the Zilliz Cloud web console.

<Supademo id="cmcst9z5t0ics9st8bbvsrqkk" title=""  />

<Procedures>

1. In the left navigation, click on **Backups**.

1. Find the target backup file and click on **...** under **Actions**. Select **Delete**.

1. Type the name of the backup file to confirm the action.

1. Click on **Delete**.

</Procedures>

### Via RESTful API\{#via-restful-api-1}

The following example deletes a backup file. For details about the RESTful API, see [Delete Backup](/reference/restful/delete-backup-v2).

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"
export CLUSTER_ID="your-cluster-id"
export BACKUP_ID="your-backup-id"

curl --request DELETE \
     --url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/${BACKUP_ID}" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Accept: application/json" \
     --header "Content-type: application/json"
```

The following is an example output.

```bash
{
  "code": 0,
  "data": {
    "backupId": "backup11_dbf5a40a6e5xxxx",
    "backupName": "medium_articles_backup4"
  }
}
```
