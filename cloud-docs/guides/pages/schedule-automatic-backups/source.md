---
title: "Schedule Automatic Backups"
description: "Zilliz Cloud allows you to enable automatic backups for your clusters, helping ensure data recovery in case of unexpected issues. Automatic backups apply to the entire cluster—backing up individual collections automatically is not supported."
---

# Schedule Automatic Backups

Zilliz Cloud allows you to enable **automatic backups** for your clusters, helping ensure data recovery in case of unexpected issues. Automatic backups apply to the **entire cluster**—backing up individual collections automatically is not supported.

<include target="saas">

Backup creation incurs additional [charges](/docs/storage-cost), with pricing based on the cloud region where the backup is stored. All backup files are stored in the same cloud region as the source cluster. For example, a cluster in `AWS us-west-2` will have its backups stored in `AWS us-west-2`.

<NextChannel action="include">

For clusters running Milvus 3.0.x, automatic backups include built index files. You cannot exclude these files. Retaining multiple backups may therefore increase your backup storage costs.

</NextChannel>

</include>

This guide walks you through how to schedule automatic backups on Zilliz Cloud. To create on-demand backups, see [Create Backup](./create-backup).

<include target="saas">

<Admonition type="info" title="Notes">

This feature is available only to **Dedicated** clusters.

</Admonition>

</include>

## Limits

- **Access control**: You must be a **project admin**, **organization owner**, or have a **custom role** with backup privileges.

- **Excluded from backup**:

    - Collection TTL settings

    - Password for the default user `db_admin` (a new password is generated during [restore](./restore-from-backup-files))

    - Cluster dynamic and scheduled scaling settings

- **Cluster shard settings**: Backed up but may be adjusted during restore if the cluster CU size is reduced, due to shard-per-CU limits. See [Zilliz Cloud Limits](./limits#shards) for details.

- **Backup job restrictions**:

    - Manual backups cannot start while an automatic backup is in progress.

    - Automatic backups will still run if a manual backup is already in progress.

- Backups are automatically deleted 60 days after the organization is frozen.

## Enable automatic backup

Automatic backup settings are cluster-specific and **disabled by default**. Because backups incur storage costs, you can control when and how Zilliz Cloud creates them. Once automatic backup is enabled, Zilliz Cloud generates an initial backup immediately, followed by recurring backups based on your specified schedule.

<include target="saas">

If you need to copy your backup file to other cloud regions for disaster recover, you can configure the copy policies while enabling automatic bakcup. For details, refer to [Copy To Other Regions](./backup-to-other-regions).

</include>

### Via web console

The following demo shows how to enable and configure automatic backups:

<Supademo id="cmcsqvpfk0gns9st8bd3faaje" title=""  />

<include target="saas">

<Procedures>

1. Navigate to your target cluster.

1. Click the **Backups** tab.

1. Turn on the switch on the **Backup Policy** card.

1. Configure the backup schedule.

    - **Timezone**: The timezone used to trigger scheduled backup events.

    - **Schedule**: Choose one of the following modes to define the schedule:

        - **Basic**: Select a frequency (weekly or monthly), then choose the day and time.

        - **Advanced**: Define the schedule by entering a cron expression. For details, see [Understand Cron Expressions](./cron-expression).

1. (Optional) You can choose to enable the [cross-region backup](./backup-to-other-regions) feature.

1. Click **Save**.

</Procedures>

</include>

<include target="paas">

<Procedures>

1. Navigate to your target cluster.

1. Click the **Backups** tab.

1. Turn on the switch on the **Backup Policy** card.

1. Configure the backup schedule.

    - **Timezone**: The timezone used to trigger scheduled backup events.

    - **Schedule**: Choose one of the following modes to define the schedule:

        - **Basic**: Select a frequency (weekly or monthly), then choose the day and time.

        - **Advanced**: Define the schedule by entering a cron expression. For details, see [Understand Cron Expressions](./cron-expression).

1. Click **Save**.

</Procedures>

</include>

### Via RESTful API

The following example enables automatic backup for a cluster. For details about the RESTful API, see [Set Backup Policy](/reference/restful/set-backup-policy-v2).

```bash
export BASE_URL="https://api.cloud.zilliz.com"
export TOKEN="YOUR_API_KEY"
export CLUSTER_ID="inxx-xxxxxxxxxxxxxxx"

curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/policy" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "frequency": "1,2,3,5",
    "startTime": "02:00-04:00",
    "retentionDays": 7,
    "enabled": true
}'
```

<include target="saas">

To also create cross-region copies for any backups created using the above policy, do as follows:

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/policy" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "frequency": "1,2,3,5",
    "startTime": "02:00-04:00",
    "retentionDays": 7,
    "enabled": true,
    "crossRegionPolicies": [
        {
            "regionId": "aws-us-west-2",
            "retentionDays": 7,
            "region": "us-west-2"
        },
        {
            "regionId": "aws-us-east-1",
            "retentionDays": 7,
            "region": "us-east-1"
        }
    ]
}'
```

</include>

The following is an example output. A backup job is immediately generated once automatic backup is enabled. You can check the progress in the [project job center](/docs/job-center).

```bash
{
    "code": 0,
    "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "status": "ENABLED"
    }
}
```

## Check backup schedule

When automatic backup is enabled, you can check its schedule.

### Via web console

The following demo shows how to check automatic backup schedule on the Zilliz Cloud web console.

<Supademo id="cmcsr43kx02umxk0ih3i31jaq" title=""  />

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Backups** tab.

1. You can see the details of the automatic backup policy and edit it if necessary.

</Procedures>

### Via RESTful API

The following example checks the automatic backup policy of a cluster. For details about the RESTful API, see [Get Backup Policy](/reference/restful/get-backup-policy-v2).

```bash
curl --request GET \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/policy" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json"
```

The following is an example output.

```bash
{
    "code": 0,
    "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "status": "ENABLED",
        "startTime": "02:00-04:00",
        "frequency": "1,2,3,5",
        "retentionDays": 7,
        "crossRegionPolicies": [
            {
                "regionId": "aws-us-west-2",
                "retentionDays": 7,
                "region": "us-west-2"
            },
            {
                "regionId": "aws-us-east-1",
                "retentionDays": 7,
                "region": "us-east-1"
            }
        ]
    }
}
```

## Disable automatic backup

You can also disable automatic backup for a cluster.

### Via web console

The following demo shows how to check automatic backup schedule on the Zilliz Cloud web console.

<Supademo id="cmcsr7chx0gu29st8s0obm37l" title=""  />

<Procedures>

1. Navigate to your target cluster.

1. Switch to the **Backups** tab.

1. Click on **Edit** on the **Backup Policy** card.

1. Turn off the switch and click on **Save**.

</Procedures>

### Via RESTful API

The following example disables automatic backup for a cluster. For details about the RESTful API, see [Set Backup Policy](/reference/restful/set-backup-policy-v2).

```bash
curl --request POST \
--url "${BASE_URL}/v2/clusters/${CLUSTER_ID}/backups/policy" \
--header "Authorization: Bearer ${TOKEN}" \
--header "Content-Type: application/json" \
-d '{
    "enabled": false
}'
```

The following is an example output.

```bash
{
    "code": 0,
    "data": {
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "status": "DISABLED"
    }
}
```

## FAQs

**How long does a backup job take?**
Backup duration depends on the size of your data. As a reference, backing up 700 MB typically takes about 1 second. If your cluster contains more than 1,000 collections, the process may take slightly longer.

**Can I perform DDL (Data Definition Language) operations during a backup?**
It is recommended to avoid major DDL (Data Definition Language) operations—such as creating or dropping collections—while a backup is in progress, as they may interfere with the process or lead to inconsistent results.

**What is the retention period of automatic backup files?**

The default retention period for automatic backups is 7 days, and you can adjust it up to a maximum of 30 days.

**Will backup files be deleted if the original cluster is dropped?**

This depends on the creation method of the backup file. All automatic backups are deleted along with the original cluster. But [manual cluster backups](./create-backup) are retained permanently and will not be deleted when the cluster is deleted. You must delete them manually if no longer needed.
