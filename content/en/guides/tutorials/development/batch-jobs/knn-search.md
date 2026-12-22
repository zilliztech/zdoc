---
title: "KNN Search | Cloud"
slug: /knn-search
beta: ON REQUEST
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "KNN search jobs run exact Top-K searches over a collection snapshot or Volume files and write ground-truth results to a Zilliz Cloud Volume. Use KNN search jobs to evaluate online search recall: save the query vectors collected in production, submit them with the stored base data via a REST API, and compare the offline-generated exact neighbors against the results returned by your online search. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-knn-search
sidebar_label: "KNN Search"
sidebar_position: 126
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/knn-search/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# KNN Search

<FeatureNote variant="region" titleHref="/docs/cloud-providers-and-regions">

This feature is only available in all applicable AWS regions. It is not available on Google Cloud and Microsoft Azure. To enable it, [contact us](https://support.zilliz.com/hc/en-us).

</FeatureNote>

The KNN search job runs exact Top-K searches over a collection snapshot or Volume files and writes ground-truth results to a Zilliz Cloud Volume. Use KNN search jobs to evaluate online search recall: save the query vectors collected in production, submit them with the stored base data via a REST API, and compare the offline-generated exact neighbors against the results returned by your online search.

## Overview\{#overview}

You submit the search base, the query vector set, and an output location in one request. Zilliz Cloud validates the parameters and permissions, creates an asynchronous job, and returns a jobId.

The job runs on the existing Spark Batch infrastructure. It reads and validates the base data and the query files, compares every query against all valid vectors in parallel, and merges local Top-K lists into a global Top-K. The result files and a manifest are written to the output Volume, and Zilliz Cloud marks the job SUCCEEDED after verifying the completion receipt.

You query or cancel the job through the Batch Jobs API and read the results after it succeeds.

The following diagram shows the procedures of a KNN search job.

![KNN search job workflow](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/a6931bc3836bf868af54242b9b4a25b576e17acc0826c6728da68858d07c86a2.jpg)

Each query searches for all valid vectors in the selected base. `resourceSize` controls the job's compute budget, and `topK` controls the maximum number of hits per query.

### Choose a search base\{#choose-a-search-base}

The search base is one of two mutually exclusive sources. Specify only the fields of the selected type:

- **A collection.** The job reads a fixed snapshot of a regular collection. By default, Zilliz Cloud creates a job-specific snapshot during job preparation, reuses it across retries, and releases it after execution. To reproduce an experiment, specify an existing snapshot by name; the job fails if the snapshot does not exist. External collections are not supported in this release.
- **Volume files.** The job reads Parquet or JSON Lines files directly from a Volume, so the base data does not need to be imported into Zilliz Cloud clusters. You specify the primary key field and the vector field of the base data.

<Admonition type="info" title="Notes">

In this release, the limits are as follows:

- The search base is a fixed snapshot of a regular collection or files on a Volume.
- Vectors are Float32.
- The supported metrics are L2, IP, and COSINE.
- File input supports Parquet and JSON Lines.
- The results are Parquet.
- All input and output resources must be in the same project and region.

</Admonition>

## Before you start\{#before-you-start}

Before submitting a KNN search job, ensure that:

- Your query vectors are pre-generated and stored in data files on a Zilliz Cloud Volume.
- If the search base is a collection, the instance belongs to the same project and region as the job, and you have the instance read-write permissions required for Data Backfill.
- If the search base is Volume files, the files stay in place until the job and its retries finish. Zilliz Cloud verifies content hashes before and after reading and fails the job if the input changes.
- The output Volume allows writes, and the output directory does not overlap the storage paths of the base data or the query files.

For the general requirements for running batch jobs, including authentication, supported file formats, input files, and output behavior, see [Batch Jobs](./batch-jobs).

## Submit a KNN search job\{#submit-a-knn-search-job}

Submit the job with `POST /v2/projects/{projectId}/jobs/knnSearch`. A successful submission returns `201` and a job summary. The request body is JSON.

<Procedures>

1. Prepare an idempotency key.

    Use an idempotency key to make job submission safe to retry. The key prevents duplicate job submissions and saves query vectors when you retry the same job request. If you resubmit the same key with the same body, Zilliz Cloud returns the previously created job. If you reuse the same key with a different body, the request fails with a conflict error. For details, see [Idempotent submission](./batch-jobs#idempotent-submission).

1. Prepare the request payload.

    The following example uses a collection snapshot as the input.

    ```bash
    export payload='{
      "description": "docs ground truth",
      "regionId": "aws-us-west-2",
      "input": {
        "type": "collection",
        "clusterId": "in-example",
        "dbName": "default",
        "collectionName": "docs",
        "vectorField": "embedding"
      },
      "query": {
        "volumeName": "queries",
        "paths": [
          "evaluation/queries-000.parquet",
          "evaluation/hour-01/"
        ],
        "format": "parquet",
        "primaryKeyField": "query_id",
        "vectorField": "embedding",
        "metric": "COSINE",
        "topK": 100
      },
      "output": {
        "type": "volume",
        "volumeName": "results",
        "path": "ground-truth/run-01/",
        "format": "parquet"
      },
      "resourceSize": "SMALL",
      "timeoutSeconds": 3600
    }'
    ```

    The following example searches a volume base. Replace the `input` object in the full example with the following:

    ```json
    {
      "input": {
        "type": "volume",
        "volumeName": "base",
        "paths": [
          "evaluation/base-00/",
          "evaluation/base-01/"
        ],
        "format": "parquet",
        "primaryKeyField": "id",
        "vectorField": "embedding"
      }
    }
    ```

    The following tables list the job-specific parameters.

    **Input object**

    | Parameter | Required | Description |
    | --- | --- | --- |
    | `type` | Yes | `collection` or `volume`. The two sources are mutually exclusive; specify only the fields of the selected type. |

    When `type` is `collection`:

    | Parameter | Required | Description |
    | --- | --- | --- |
    | `clusterId` | Yes | The ID of the instance that hosts the collection. The instance must belong to the project and region of the job. Permissions follow the instance read-write checks used by Data Backfill. |
    | `dbName` | Yes | The database of the collection. Pass `default` for the default database. |
    | `collectionName` | Yes | The name of a regular collection. External collections are not supported in this release. |
    | `snapshotName` | No | The snapshot to search, up to 256 UTF-8 bytes. By default, Zilliz Cloud creates a job-specific snapshot during job preparation. Specify an existing snapshot to reproduce an experiment; the job fails if the snapshot does not exist. |

    When `type` is `volume`:

    | Parameter | Required | Description |
    | --- | --- | --- |
    | `volumeName` | Yes | The name of the Volume that stores the base files. |
    | `paths` | Yes | 1–100 Volume-relative file paths or directory prefixes. A directory ends with `/` and only its direct files are read. The path rules are the same as `query.paths`. |
    | `format` | No | `parquet` or `json`. The default is `parquet`. `json` means UTF-8 JSON Lines with one object per line. The base and the query set can use different formats. |
    | `primaryKeyField` | Yes | The ID column of the base data, up to 256 UTF-8 bytes. The type is `int64` or `string`, and values cannot be NULL. Do not pass this field for a collection input; the snapshot primary key is used. |
    | `vectorField` | Yes | The vector column of the base data, up to 256 UTF-8 bytes. A collection uses a FloatVector field; Parquet uses `array<float32>`; JSON numeric arrays are converted to float32. |

    **Query object**

    | Parameter | Required | Description |
    | --- | --- | --- |
    | `volumeName` | Yes | The name of the Volume that stores the query files. The Volume must allow reads. |
    | `paths` | Yes | 1–100 Volume-relative paths, each a string of up to 2,048 UTF-8 bytes. A directory ends with `/` and selects only the files that match `format` directly inside it. Subdirectories are not traversed, and wildcards are not supported. The expanded file list is deduplicated and fixed. |
    | `format` | No | `parquet` or `json`. The default is `parquet`. All paths use the same format. `json` means UTF-8 JSON Lines with one object per line; a whole-file JSON array is not supported in this release. |
    | `primaryKeyField` | No | The ID column of the query files, up to 256 UTF-8 bytes. The default is `query_id`. Values must be non-empty strings that are globally unique. |
    | `vectorField` | Yes | The vector column of the query files, up to 256 UTF-8 bytes. The dimension must match the input. Parquet uses `array<float32>`; JSON uses numeric arrays, which are converted to float32 and validated. |
    | `metric` | Yes | `L2`, `IP`, or `COSINE`. Specify the metric explicitly; it is not inferred from the index. |
    | `topK` | No | The maximum number of hits per query, in the range 1–1024. The default is `100`. Pass a number in JSON. If the base has fewer than K valid vectors, all of them are returned. |

    **Output object**

    | Parameter | Required | Description |
    | --- | --- | --- |
    | `type` | Yes | `volume`. |
    | `volumeName` | Yes | The name of the result Volume. The Volume must allow writes. |
    | `path` | Yes | A single unoccupied Volume-relative directory, ending with `/`, up to 2,048 UTF-8 bytes. It must not overlap the storage paths of the base or query inputs. |
    | `format` | No | Only `parquet` is supported, which is also the default. |
    | `writeMode` | No | Only `ERROR_IF_EXISTS` is supported, which is also the default. Existing data is never overwritten. |

    Field names in both inputs match top-level column names exactly, and the platform injects the access credentials. The common fields `description`, `regionId`, `resourceSize`, and `timeoutSeconds` follow the [Batch Jobs](./batch-jobs) payload.

1. Submit the payload.

    ```bash
    export API_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

    curl --request POST \
        --url "https://api.cloud.zilliz.com/v2/projects/{projectId}/jobs/knnSearch" \
        --header "Authorization: Bearer ${API_KEY}" \
        --header "Idempotency-Key: batch-job-20260730-006" \
        --header "Content-Type: application/json" \
        --data "${payload}"
    ```

    The request returns after the job is created. The `201` response includes a job ID that you can use to monitor its progress. The following example shows a successful response:

    ```json
    {
      "code": 0,
      "data": {
        "jobId": "job-xxxxxxxx",
        "projectId": "proj-xxxxxxxx",
        "type": "SPARK",
        "description": "docs ground truth",
        "status": "PENDING",
        "regionId": "aws-us-west-2",
        "clusterId": "in-xxxxxxxx",
        "createdAt": null,
        "startedAt": null,
        "finishedAt": null,
        "durationSeconds": null
      }
    }
    ```

</Procedures>

## Monitor the job\{#monitor-the-job}

After submitting the request, use the returned job ID to monitor the job until it reaches a terminal state. You can view the job status and details, list existing jobs, or cancel the job while it is still in a cancelable state.

When the job succeeds, verify that the expected output is available at the path specified in the request.

For instructions, job states, and state transitions, see [Manage Batch Jobs](./manage-batch-jobs).

## Result files\{#result-files}

The job writes the following files to the output directory:

- `neighbors/*.parquet`: the hit table with the exact neighbors of each query.
- `queries/*.parquet`: the query count table, including queries with zero hits.
- `manifest.json`: the input versions, the search parameters, and the file list.

The Jobs API returns the result location. Downloading the files requires separate read authorization on the result Volume. The credential issued by `/v2/volumes/apply` is for uploads and cannot be used for downloads.

## Behavior and semantics\{#behavior-and-semantics}

- **Authorization.** Submitting the job requires the project-level `observability:manage` permission, consistent with existing Spark batch jobs. A collection base reuses the Data Backfill instance read-write permissions and storage role. Volume bases and query sets require read permission, and the output requires write permission. Each input and output binds its own access identity.
- **Fixed inputs.** The snapshot and the file list are fixed before execution and reused across retries. The manifest records the actual sources. Volume files are verified by content hash before and after reading; the job fails if the input changes.
- **Snapshot management.** When `snapshotName` is omitted, Zilliz Cloud creates a job-specific snapshot, reuses it across retries, and releases it after execution. A customer snapshot specified by name is not deleted. Results reflect the data visible to the snapshot.
- **Exact Top-K.** The hit set is produced by exact comparison over all valid vectors. Scores are recomputed with vector functions, and each hit is assigned a rank. L2 returns the squared distance, where a smaller value is better; IP and COSINE return similarity, where a larger value is better. Recomputed scores may differ from engine scores by floating-point differences. The result includes the match of a query against itself; duplicate base IDs are not merged, and the order of equal scores is not fixed.
- **Data validation.** Query IDs must be globally unique non-empty strings. Base IDs must have a consistent type. All vectors must have the same dimension. An empty query set, a malformed format, a NULL ID or vector, NaN or Inf values, float32 overflow, a COSINE zero vector, or values beyond the engine range fail the job. An empty base returns zero hits.
- **Complete delivery.** Each execution attempt writes to its own directory. The manifest is generated after all results are complete, and Zilliz Cloud atomically registers the success reference and the terminal state. Failed, canceled, and late-reported attempts do not publish partial results.

## Next steps\{#next-steps}

- [Manage Batch Jobs](./manage-batch-jobs): query job status, cancel a job, and handle job errors.
- [Batch Jobs](./batch-jobs): the payload structure shared by all built-in jobs.
