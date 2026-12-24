---
title: "jobs | Cloud"
slug: /cloud-sdk/services/spark/jobs
sidebar_label: "jobs"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Client for Spark batch jobs, accessed as `client.spark.jobs`. | Cloud"
sidebar_position: 447
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# jobs

Client for Spark batch jobs, accessed as `client.spark.jobs`.

Use `client.spark.jobs` to manage global Spark batch jobs.

## Client\{#client}

```python
zilliz_sdk.data.spark.SparkJobsClient
```

- Client: `SparkJobsClient` — `client.spark.jobs`
- Data plane

## Methods\{#methods}
- [`cancel()`](./jobs/cancel.md)
- [`cancel_spark_job()`](./jobs/cancel_spark_job.md)
- [`create_exact_search_job()`](./jobs/create_exact_search_job.md)
- [`create_spark_anomaly_detection_job()`](./jobs/create_spark_anomaly_detection_job.md)
- [`create_spark_backfill_job()`](./jobs/create_spark_backfill_job.md)
- [`create_spark_backfill_precheck_job()`](./jobs/create_spark_backfill_precheck_job.md)
- [`create_spark_jar_job()`](./jobs/create_spark_jar_job.md)
- [`create_spark_kmeans_job()`](./jobs/create_spark_kmeans_job.md)
- [`create_spark_pk_deduplicate_job()`](./jobs/create_spark_pk_deduplicate_job.md)
- [`create_spark_py_spark_job()`](./jobs/create_spark_py_spark_job.md)
- [`create_spark_vector_deduplicate_job()`](./jobs/create_spark_vector_deduplicate_job.md)
- [`describe_spark_job()`](./jobs/describe_spark_job.md)
- [`get()`](./jobs/get.md)
- [`get_spark_job_logs()`](./jobs/get_spark_job_logs.md)
- [`iter()`](./jobs/iter.md)
- [`list()`](./jobs/list.md)
- [`logs()`](./jobs/logs.md)
- [`submit_anomaly_detection()`](./jobs/submit_anomaly_detection.md)
- [`submit_backfill()`](./jobs/submit_backfill.md)
- [`submit_backfill_precheck()`](./jobs/submit_backfill_precheck.md)
- [`submit_dedup_pk()`](./jobs/submit_dedup_pk.md)
- [`submit_dedup_vector()`](./jobs/submit_dedup_vector.md)
- [`submit_exact_search()`](./jobs/submit_exact_search.md)
- [`submit_jar()`](./jobs/submit_jar.md)
- [`submit_kmeans()`](./jobs/submit_kmeans.md)
- [`submit_pyspark()`](./jobs/submit_pyspark.md)
